
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { addRestaurant } from "@/data/db";
import type { Restaurant } from "@/types";
import { RestaurantForm } from "@/components/admin/restaurant-form";
import { Loader2, ShieldAlert, ArrowLeft, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function NewRestaurantPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading, isAdmin } = useAuth(); // Use isAdmin from context
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/restaurants/new");
      } else if (!isAdmin) { // Check derived isAdmin
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router, isAdmin]);

  const handleSubmit = async (data: Omit<Restaurant, 'id' | 'menu' | 'rating'>) => {
    setIsSubmitting(true);
    console.log("[NewRestaurantPage] Attempting to add restaurant with data:", data);
    try {
      const newRestaurant = await addRestaurant(data);
      toast({
        title: "Restaurant Added!",
        description: `${newRestaurant.name} has been successfully added.`,
        variant: "default",
      });
      router.push("/admin/restaurants");
    } catch (error: any) {
      console.error("[NewRestaurantPage] Failed to add restaurant:", error.message, error.stack, error);
      toast({
        title: "Failed to Add Restaurant",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!isLoggedIn || !isAdmin) { // Check derived isAdmin
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
        <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
        <Button onClick={() => router.push('/')} className="mt-6">Go to Homepage</Button>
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
            <Store className="h-7 w-7 text-primary" /> Add New Restaurant
          </CardTitle>
          <CardDescription>Fill in the details for the new restaurant.</CardDescription>
        </CardHeader>
        <CardContent>
          <RestaurantForm 
            onSubmit={handleSubmit} 
            isSubmitting={isSubmitting} 
          />
        </CardContent>
      </Card>
    </div>
  );
}
