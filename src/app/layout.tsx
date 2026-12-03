import type { Metadata } from "next";
import { Inter } from "next/font/google";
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

export const metadata: Metadata = {
  title: {
    default: "Checkly — International Check Ordering Platform",
    template: "%s | Checkly",
  },
  description:
    "Order Personal Single Checks, Business Checks, Cashier's Checks, and Bill Pay Checks with instant live preview and tracked delivery to the USA, Canada, and the UK.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const auth = await getAuthContext();

  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-white text-[#171717] font-sans">
        <CartProvider initialUser={auth.user} supabaseConfigured={auth.configured}>
          <Navbar initialUser={auth.user} isAdmin={auth.isAdmin} />
          <main className="flex-1 flex flex-col">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
