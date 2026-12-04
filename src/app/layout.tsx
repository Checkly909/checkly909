import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { CartProvider } from "@/components/providers/CartProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getAuthContext } from "@/lib/supabase/auth";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

/* Editorial display face for headlines and the written amount on a check.
   Self-hosted (SIL Open Font License) so builds never depend on a font CDN. */
const instrument = localFont({
  src: [
    { path: "./fonts/InstrumentSerif-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/InstrumentSerif-Italic.ttf", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Checkly — International Check Ordering Platform",
    template: "%s | Checkly",
  },
  description:
    "Order Personal Single Checks, Business Checks, Cashier's Checks, and Bill Pay Checks with an instant live preview and tracked delivery to the USA, Canada, and the UK.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const auth = await getAuthContext();

  return (
    <html
      lang="en"
      className={` ${inter.variable} ${instrument.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-white text-ink font-sans antialiased">
        <CartProvider initialUser={auth.user} supabaseConfigured={auth.configured}>
          <Navbar initialUser={auth.user} isAdmin={auth.isAdmin} />
          <main className="flex-1 flex flex-col">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
