import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DealoraProvider } from "@/components/DealoraProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingAssistantDrawer } from "@/components/AssistantPanel";

export const metadata: Metadata = {
  title: {
    default: "DEALORA — Everything worth shopping. All in one place.",
    template: "%s | DEALORA",
  },
  description:
    "Pakistan's complete shopping intelligence platform: verified sales, new arrivals, price comparisons, Deal Scores, and live Pakistani brand tracking.",
  openGraph: {
    title: "DEALORA — Pakistan's Complete Shopping Intelligence Platform",
    description:
      "Discover more. Spend smarter. Every Pakistani brand, verified sale, new arrival, and price comparison in one destination.",
    type: "website",
    locale: "en_PK",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0D6E52",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-ivory text-ink min-h-screen flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
        >
          Skip to main content
        </a>
        <DealoraProvider>
          <Navbar />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <FloatingAssistantDrawer />
        </DealoraProvider>
      </body>
    </html>
  );
}
