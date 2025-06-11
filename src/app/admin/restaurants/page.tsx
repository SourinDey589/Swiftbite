
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { getRestaurants } from "@/data/db";
import type { Restaurant } from "@/types";
import { Loader2, ShieldAlert, Store, Edit, Trash2, PlusCircle, ListFilter } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Image from "next/image";

export default function RestaurantManagementPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading } = useAuth();
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/restaurants");
      } else if (adminUser && !adminUser.isAdmin) {
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router]);

  useEffect(() => {
    if (adminUser?.isAdmin) {
      const fetchRestaurants = async () => {
        setLoadingRestaurants(true);
        try {
          const allRestaurants = await getRestaurants();
          setRestaurants(allRestaurants.sort((a, b) => a.name.localeCompare(b.name)));
        } catch (error) {
          console.error("Failed to fetch restaurants:", error);
          // Add toast notification for error
        } finally {
          setLoadingRestaurants(false);
        }
      };
      fetchRestaurants();
    }
  }, [adminUser]);

  if (authLoading || (isLoggedIn && !adminUser?.isAdmin && loadingRestaurants)) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Restaurant Management...</p>
      </div>
    );
  }

  if (!isLoggedIn || !adminUser?.isAdmin) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
        <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
        <Button onClick={() => router.push('/')} className="mt-6">Go to Homepage</Button>
      </div>
    );
  }

  const filteredRestaurants = restaurants.filter(r => 
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.cuisine.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container py-8">
      <header className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline text-primary flex items-center gap-2">
            <Store className="h-8 w-8" /> Restaurant Management
          </h1>
          <p className="text-muted-foreground mt-1">View, search, and manage all restaurants.</p>
        </div>
        <Button variant="default"> 
          <PlusCircle className="mr-2 h-4 w-4" /> Add New Restaurant (Placeholder)
        </Button>
      </header>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>All Restaurants ({filteredRestaurants.length})</CardTitle>
          <CardDescription>Browse and manage registered restaurants and their menus.</CardDescription>
           <div className="flex gap-2 mt-2">
            <Input 
                type="search" 
                placeholder="Search by name or cuisine..." 
                className="max-w-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            {/* Placeholder for advanced filters */}
            <Button variant="outline" className="ml-auto">
                <ListFilter className="mr-2 h-4 w-4" /> Filters
            </Button>
           </div>
        </CardHeader>
        <CardContent>
          {loadingRestaurants ? (
             <div className="flex justify-center items-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
             </div>
          ) : filteredRestaurants.length === 0 ? (
            <p className="text-center text-muted-foreground py-10">No restaurants found matching your criteria, or no restaurants added yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px]">Image</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Cuisine</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Menu Items</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRestaurants.map((restaurant) => (
                    <TableRow key={restaurant.id}>
                      <TableCell>
                        <Image 
                            src={restaurant.imageUrl || "https://placehold.co/100x100.png"} 
                            alt={restaurant.name}
                            width={60}
                            height={60}
                            className="rounded-md object-cover aspect-square"
                            data-ai-hint={restaurant['data-ai-hint'] || 'restaurant exterior'}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{restaurant.name}</TableCell>
                      <TableCell>{restaurant.cuisine}</TableCell>
                      <TableCell>
                        <Badge variant={restaurant.rating >= 4.5 ? "default" : restaurant.rating >= 4 ? "secondary" : "outline"}>
                          {restaurant.rating.toFixed(1)}
                        </Badge>
                      </TableCell>
                       <TableCell>{restaurant.menu?.length || 0} items</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="outline" size="sm" className="hover:border-primary">
                            {/* <Link href={`/admin/restaurants/${restaurant.id}/edit`}> */}
                                <Edit className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Edit</span>
                            {/* </Link> */}
                        </Button>
                        <Button variant="destructive" size="sm" className="hover:bg-destructive/80">
                          <Trash2 className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Delete</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
