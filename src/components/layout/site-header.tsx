
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { LogOut, User as UserIcon, Utensils, Brain, ShoppingBasket, History, Shield, Bike, ChefHat, Search, Bell, LayoutGrid, Contact } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { useCart } from "@/hooks/use-cart";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { getPendingRestaurantApplications } from "@/data/db";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RestaurantSearch } from "@/components/restaurants/restaurant-search";

export function SiteHeader() {
  const { user, isLoggedIn, loading, isAdmin, isAgent, isRestaurantOwner } = useAuth();
  const { totalItems } = useCart();
  const router = useRouter();
  const [pendingApplicationsCount, setPendingApplicationsCount] = useState(0);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    // Only admins need to see this count
    if (isAdmin) {
      const fetchPendingApps = async () => {
        try {
          // This function now specifically gets pending applications
          const apps = await getPendingRestaurantApplications();
          setPendingApplicationsCount(apps.length);
        } catch (error) {
          console.error("Failed to fetch pending applications for header:", error);
        }
      };
      
      fetchPendingApps();
      
      // Note: For a production app, you might want to use a real-time listener 
      // or periodic refetching here to keep the count updated without a page reload.
    }
  }, [isAdmin]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/"); 
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };
  
  const getInitials = (name: string | undefined | null) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`;
    }
    return name[0];
  };

  const isCustomer = isLoggedIn && !isAdmin && !isAgent && !isRestaurantOwner;
  const isGuestOrCustomer = !isAdmin && !isAgent && !isRestaurantOwner;

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Utensils className="h-6 w-6 text-primary" />
          <span className="font-bold text-xl font-headline text-primary">SwiftBites</span>
        </Link>
        <nav className="hidden md:flex items-center gap-4 md:gap-6">
          <Link href="/restaurants" className="text-sm font-medium text-foreground/70 transition-colors hover:text-foreground">
            Restaurants
          </Link>
          <Link href="/categories" className="text-sm font-medium text-foreground/70 transition-colors hover:text-foreground flex items-center gap-1">
              <LayoutGrid className="h-4 w-4" /> Categories
          </Link>

          {/* Customer specific links */}
          {isCustomer && (
             <>
                <Link href="/recommendations" className="text-sm font-medium text-foreground/70 transition-colors hover:text-foreground flex items-center gap-1">
                    <Brain className="h-4 w-4" /> AI Picks
                </Link>
                <Link href="/my-orders" className="text-sm font-medium text-foreground/70 transition-colors hover:text-foreground flex items-center gap-1">
                    <History className="h-4 w-4" /> My Orders
                </Link>
             </>
          )}
        </nav>
        <div className="flex items-center gap-2">
          {/* Role-specific dashboards */}
           {isLoggedIn && isAgent && (
            <Link href="/agent/dashboard" className="text-sm font-medium text-green-600 hover:text-green-700 flex items-center gap-1">
              <Bike className="h-4 w-4" /> Agent Dashboard
            </Link>
          )}
          {isLoggedIn && isRestaurantOwner && (
            <Link href="/restaurant/dashboard" className="text-sm font-medium text-purple-600 hover:text-purple-700 flex items-center gap-1">
              <ChefHat className="h-4 w-4" /> Restaurant Hub
            </Link>
          )}
          {isLoggedIn && isAdmin && (
            <>
              <Link href="/admin/restaurants" className="relative">
                <Button variant="ghost" size="icon" aria-label="View pending applications">
                  <Bell className="h-5 w-5" />
                </Button>
                {pendingApplicationsCount > 0 && (
                  <Badge variant="destructive" className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center rounded-full p-0 pointer-events-none">
                    {pendingApplicationsCount}
                  </Badge>
                )}
              </Link>
              <Link href="/admin/dashboard" className="text-sm font-medium text-primary hover:text-primary/80 flex items-center gap-1">
                <Shield className="h-4 w-4" /> Admin
              </Link>
            </>
          )}
           
          <Dialog open={isSearchOpen} onOpenChange={setIsSearchOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="hidden md:inline-flex">
                    <Search className="h-5 w-5" />
                    <span className="sr-only">Search</span>
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Search for Restaurants or Dishes</DialogTitle>
                </DialogHeader>
                <RestaurantSearch onSearch={() => setIsSearchOpen(false)} />
            </DialogContent>
          </Dialog>


          {/* Cart for guests and customers */}
          {isGuestOrCustomer && (
            <Link href="/cart" className="relative">
                <Button variant="ghost" size="icon">
                <ShoppingBasket className="h-5 w-5" />
                <span className="sr-only">Shopping Cart</span>
                </Button>
                {totalItems > 0 && (
                <Badge variant="destructive" className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center rounded-full p-0">
                    {totalItems}
                </Badge>
                )}
            </Link>
          )}

          {/* User Menu */}
          {loading ? (
            <div className="h-9 w-20 animate-pulse rounded-full bg-muted" />
          ) : isLoggedIn && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                     <AvatarImage src={user.photoURL || undefined} alt={user.fullName || 'User'} />
                    <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{user.fullName || user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                 <div className="md:hidden">
                    <DropdownMenuItem onClick={() => router.push('/restaurants')}>
                        Restaurants
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/categories')}>
                        Categories
                    </DropdownMenuItem>
                    {isCustomer && (
                        <>
                            <DropdownMenuItem onClick={() => router.push('/recommendations')}>AI Picks</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => router.push('/my-orders')}>My Orders</DropdownMenuItem>
                        </>
                    )}
                     <DropdownMenuSeparator />
                </div>
                {isAgent && (
                  <DropdownMenuItem onClick={() => router.push('/agent/dashboard')}>
                    <Bike className="mr-2 h-4 w-4" />
                    <span>Agent Dashboard</span>
                  </DropdownMenuItem>
                )}
                 {isRestaurantOwner && (
                  <DropdownMenuItem onClick={() => router.push('/restaurant/dashboard')}>
                    <ChefHat className="mr-2 h-4 w-4" />
                    <span>Restaurant Hub</span>
                  </DropdownMenuItem>
                )}
                {isCustomer && (
                  <>
                    <DropdownMenuItem onClick={() => router.push('/profile')}>
                      <Contact className="mr-2 h-4 w-4" />
                      <span>My Profile</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/my-orders')}>
                      <History className="mr-2 h-4 w-4" />
                      <span>My Orders</span>
                    </DropdownMenuItem>
                  </>
                )}
                {isAdmin && (
                   <DropdownMenuItem onClick={() => router.push('/admin/dashboard')}>
                    <Shield className="mr-2 h-4 w-4" />
                    <span>Admin Dashboard</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button size="sm" asChild>
              <Link href="/login">Join Us</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
