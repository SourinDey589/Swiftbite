
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter, useParams } from "next/navigation";
import { getRestaurantById, updateRestaurant } from "@/data/db";
import type { Restaurant } from "@/types";
import { RestaurantForm } from "@/components/admin/restaurant-form";
import { Loader2, ShieldAlert, ArrowLeft, Store, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function EditRestaurantPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const restaurantId = params.restaurantId as string;
  const { toast } = useToast();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace(`/login?redirect=/admin/restaurants/${restaurantId}/edit`);
      } else if (adminUser && !adminUser.isAdmin) {
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router, restaurantId]);

  useEffect(() => {
    if (adminUser?.isAdmin && restaurantId) {
      const fetchRestaurant = async () => {
        setLoadingRestaurant(true);
        console.log(`[EditRestaurantPage] Fetching restaurant with ID: ${restaurantId}`);
        try {
          const fetchedRestaurant = await getRestaurantById(restaurantId);
          if (fetchedRestaurant) {
            setRestaurant(fetchedRestaurant);
            console.log("[EditRestaurantPage] Restaurant data fetched:", fetchedRestaurant);
          } else {
            toast({ title: "Restaurant not found", variant: "destructive" });
            console.warn(`[EditRestaurantPage] Restaurant not found with ID: ${restaurantId}`);
            router.push("/admin/restaurants");
          }
        } catch (error: any) {
          console.error("[EditRestaurantPage] Failed to fetch restaurant:", error.message, error.stack, error);
          toast({ title: "Failed to load restaurant data", description: String(error), variant: "destructive" });
        } finally {
          setLoadingRestaurant(false);
        }
      };
      fetchRestaurant();
    }
  }, [adminUser, restaurantId, router, toast]);

  const handleSubmit = async (data: Omit<Restaurant, 'id' | 'menu' | 'rating'>) => {
    if (!restaurant) return;
    setIsSubmitting(true);
    console.log(`[EditRestaurantPage] Attempting to update restaurant ${restaurantId} with data:`, data);
    try {
      await updateRestaurant(restaurantId, data);
      toast({
        title: "Restaurant Updated!",
        description: `${data.name} has been successfully updated.`,
        variant: "default",
      });
      router.push("/admin/restaurants");
    } catch (error: any) {
      console.error(`[EditRestaurantPage] Failed to update restaurant ${restaurantId}:`, error.message, error.stack, error);
      toast({
        title: "Failed to Update Restaurant",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || loadingRestaurant) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Restaurant Data...</p>
      </div>
    );
  }

  if (!isLoggedIn || !adminUser?.isAdmin) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
      </div>
    );
  }
  
  if (!restaurant && !loadingRestaurant) {
     return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <Utensils className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-3xl font-bold font-headline">Restaurant Not Found</h1>
        <p className="text-muted-foreground mt-2">The restaurant you are trying to edit does not exist.</p>
        <Button onClick={() => router.push('/admin/restaurants')} className="mt-6" variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Restaurant List
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <Button variant="outline" onClick={() => router.push('/admin/restaurants')} className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Restaurant List
      </Button>
      <Card className="max-w-2xl mx-auto shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-headline flex items-center gap-2">
            <Store className="h-7 w-7 text-primary" /> Edit Restaurant
          </CardTitle>
          <CardDescription>Modify the details for {restaurant?.name}.</CardDescription>
        </CardHeader>
        <CardContent>
          {restaurant && (
            <RestaurantForm 
              onSubmit={handleSubmit} 
              isSubmitting={isSubmitting} 
              defaultValues={restaurant}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
