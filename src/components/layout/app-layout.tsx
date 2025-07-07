
"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { AgentHeader } from "@/components/layout/agent-header";
import { AgentFooter } from "@/components/layout/agent-footer";
import { Loader2 } from "lucide-react";


// A new client component to handle the conditional logic
export function AppLayout({ children }: { children: ReactNode }) {
  const { isAgent, loading } = useAuth();
  const pathname = usePathname();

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

  // Default layout for customers and non-logged-in users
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
