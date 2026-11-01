import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Inter, JetBrains_Mono } from "next/font/google";

import { AppProvider } from "@/components/AppProvider";
import { Shell } from "@/components/Shell";

import "./globals.css";

/**
 * Display face is Chakra Petch — squarish, technical, reads as instrumentation
 * rather than prose. Inter carries body copy and JetBrains Mono the telemetry
 * labels, matching the adopted interface's three-tier type system.
 */
const chakra = Chakra_Petch({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-chakra",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Smart Harvest — Precision Agriculture Intelligence",
    template: "%s · Smart Harvest",
  },
  description:
    "Satellite NDVI telemetry, AI leaf-disease diagnosis, IoT soil sensing and weather intelligence for farm fields.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9f1e9" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1611" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${chakra.variable} ${inter.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppProvider>
          <Shell>{children}</Shell>
        </AppProvider>
      </body>
    </html>
  );
}
