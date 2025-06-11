
"use client";

import { useEffect, useState, useCallback } from "react"; // Added useCallback
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { getRestaurants, deleteRestaurant } from "@/data/db";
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
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function RestaurantManagementPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [restaurantToDelete, setRestaurantToDelete] = useState<Restaurant | null>(null);

  const fetchRestaurants = useCallback(async () => {
    setLoadingRestaurants(true);
    console.log("[RestaurantManagementPage] Fetching restaurants...");
    try {
      const allRestaurants = await getRestaurants();
      setRestaurants(allRestaurants.sort((a, b) => a.name.localeCompare(b.name)));
      console.log("[RestaurantManagementPage] Restaurants fetched:", allRestaurants.length);
    } catch (error: any) {
      console.error("[RestaurantManagementPage] Failed to fetch restaurants:", error.message, error.stack, error);
      toast({ title: "Failed to load restaurants", description: String(error), variant: "destructive" });
    } finally {
      setLoadingRestaurants(false);
    }
  }, [toast]);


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
      fetchRestaurants();
    }
  }, [adminUser, fetchRestaurants]);

  const handleDeleteRestaurant = async () => {
    if (!restaurantToDelete) return;
    console.log(`[RestaurantManagementPage] Attempting to delete restaurant: ${restaurantToDelete.id} - ${restaurantToDelete.name}`);
    try {
      await deleteRestaurant(restaurantToDelete.id);
      toast({
        title: "Restaurant Deleted",
        description: `${restaurantToDelete.name} has been successfully deleted.`,
        variant: "default",
      });
      setRestaurantToDelete(null); // Close dialog
      fetchRestaurants(); // Refresh the list
    } catch (error: any) {
      console.error(`[RestaurantManagementPage] Failed to delete restaurant ${restaurantToDelete.id}:`, error.message, error.stack, error);
      toast({
        title: "Failed to Delete Restaurant",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
      setRestaurantToDelete(null); // Close dialog even on error
    }
  };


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
        <Button asChild variant="default"> 
          <Link href="/admin/restaurants/new">
            <PlusCircle className="mr-2 h-4 w-4" /> Add New Restaurant
          </Link>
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
            <Button variant="outline" className="ml-auto" disabled> {/* Placeholder */}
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
                        <Badge variant={restaurant.rating && restaurant.rating >= 4.5 ? "default" : restaurant.rating && restaurant.rating >= 4 ? "secondary" : "outline"}>
                          {restaurant.rating?.toFixed(1) || 'N/A'}
                        </Badge>
                      </TableCell>
                       <TableCell>{restaurant.menu?.length || 0} items</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="outline" size="sm" className="hover:border-primary" asChild>
                            <Link href={`/admin/restaurants/${restaurant.id}/edit`}>
                                <Edit className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Edit</span>
                            </Link>
                        </Button>
                        <AlertDialogTrigger asChild>
                           <Button variant="destructive" size="sm" className="hover:bg-destructive/80" onClick={() => setRestaurantToDelete(restaurant)}>
                             <Trash2 className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Delete</span>
                           </Button>
                        </AlertDialogTrigger>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Alert Dialog for Delete Confirmation */}
      <AlertDialog open={!!restaurantToDelete} onOpenChange={(open) => !open && setRestaurantToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the restaurant
              "{restaurantToDelete?.name}" and all its associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setRestaurantToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteRestaurant}>
              Yes, delete restaurant
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
