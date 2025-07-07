
import type { Metadata } from "next";
import { PT_Sans } from 'next/font/google'; // Correct import for next/font
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/providers/auth-provider";
import { CartProvider } from "@/providers/cart-provider";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

// Initialize PT Sans font
const ptSans = PT_Sans({
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-pt-sans', // CSS variable name for Tailwind
});

export const metadata: Metadata = {
  title: "SwiftBites - Fast & Delicious Food Delivery",
  description: "Order your favorite meals from local restaurants with SwiftBites.",
  icons: null, // Explicitly set to null to prevent Next.js from inferring icons from this layout
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Apply the font variable to the html tag for Tailwind to use
    <html lang="en" suppressHydrationWarning className={`${ptSans.variable}`}>
      {/* 
        Next.js App Router handles the <head> tag construction based on metadata.
        No explicit <head> tag should be here. Font links are handled by next/font.
      */}
      <body className="font-body antialiased min-h-screen bg-background flex flex-col">
        <AuthProvider>
          <CartProvider>
            <div className="flex flex-col min-h-screen">
              <SiteHeader />
              <main className="flex-grow flex flex-col">
                {children}
              </main>
              <SiteFooter />
            </div>
            <Toaster />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
