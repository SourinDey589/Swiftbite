
"use client";

import { ReactNode, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { AgentHeader } from "@/components/layout/agent-header";
import { AgentFooter } from "@/components/layout/agent-footer";
import { RestaurantHeader } from "@/components/layout/restaurant-header";
import { RestaurantFooter } from "@/components/layout/restaurant-footer";
import { Loader2 } from "lucide-react";


// A new client component to handle the conditional logic
export function AppLayout({ children }: { children: ReactNode }) {
  const { isAgent, isRestaurantOwner, loading } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    document.body.classList.remove('theme-admin');
    if (pathname.startsWith('/admin')) {
      document.body.classList.add('theme-admin');
    }
  }, [pathname]);

  // Pages that have their own full-screen layout and should not be wrapped
  const standalonePages = ['/login', '/signup'];

  if (standalonePages.includes(pathname)) {
    return <>{children}</>;
  }
  
  if (loading) {
    return (
       <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-16 w-16 animate-spin text-primary" />
       </div>
    )
  }

  if (isAgent) {
    return (
      <div className="flex flex-col min-h-screen">
        <AgentHeader />
        <main className="flex-grow flex flex-col bg-muted/20">
            {children}
        </main>
        <AgentFooter />
      </div>
    );
  }

  if (isRestaurantOwner) {
    return (
      <div className="flex flex-col min-h-screen">
        <RestaurantHeader />
        <main className="flex-grow flex flex-col bg-muted/20">
            {children}
        </main>
        <RestaurantFooter />
      </div>
    );
  }

  // Default layout for customers and admins
  return (
    <div className="flex flex-col min-h-screen">
      <SiteHeader />
      <main className="flex-grow flex flex-col">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
