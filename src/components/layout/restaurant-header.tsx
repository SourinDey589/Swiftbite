
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { LogOut, User as UserIcon, ChefHat, LayoutDashboard, Settings, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { auth } from "@/lib/firebase-config";

export function RestaurantHeader() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/"); 
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/restaurant/dashboard" className="flex items-center gap-2">
          <ChefHat className="h-6 w-6 text-primary" />
          <span className="font-bold text-xl font-headline text-primary">SwiftBites Restaurant Hub</span>
        </Link>
        <nav className="flex items-center gap-4 md:gap-6">
           <Link href="/restaurant/dashboard" className="text-sm font-medium text-foreground/70 transition-colors hover:text-foreground flex items-center gap-1">
              <LayoutDashboard className="h-4 w-4" /> Dashboard
            </Link>
             <Link href={`/restaurant/reviews?restaurantId=${user?.restaurantId}`} className="text-sm font-medium text-foreground/70 transition-colors hover:text-foreground flex items-center gap-1">
              <MessageSquare className="h-4 w-4" /> Reviews
            </Link>
          {loading ? (
            <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <UserIcon className="h-5 w-5" />
                  <span className="sr-only">User menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{user?.fullName || user?.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/restaurant/dashboard')}>
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  <span>Dashboard</span>
                </DropdownMenuItem>
                 <DropdownMenuItem onClick={() => router.push(`/restaurant/manage?restaurantId=${user?.restaurantId}`)}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Manage Restaurant</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push(`/restaurant/reviews?restaurantId=${user?.restaurantId}`)}>
                  <MessageSquare className="mr-2 h-4 w-4" />
                  <span>View Reviews</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </nav>
      </div>
    </header>
  );
}
