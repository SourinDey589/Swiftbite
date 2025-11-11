
import type { Metadata } from "next";
import { PT_Sans } from 'next/font/google';
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/providers/auth-provider";
import { CartProvider } from "@/providers/cart-provider";
import { AppLayout } from "@/components/layout/app-layout";
import { FirebaseProvider } from "@/firebase/provider";


const ptSans = PT_Sans({
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-pt-sans',
});

// Metadata is now static as it applies to the whole app shell
export const metadata: Metadata = {
  title: "SwiftBites - Fast & Delicious Food Delivery",
  description: "Order your favorite meals from local restaurants with SwiftBites.",
  icons: null,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${ptSans.variable}`}>
      <body className="font-body antialiased min-h-screen bg-background flex flex-col">
        <FirebaseProvider>
          <AuthProvider>
            <CartProvider>
              <AppLayout>{children}</AppLayout>
              <Toaster />
            </CartProvider>
          </AuthProvider>
        </FirebaseProvider>
      </body>
    </html>
  );
}
