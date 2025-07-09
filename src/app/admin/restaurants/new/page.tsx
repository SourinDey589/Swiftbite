
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter, useSearchParams } from "next/navigation";
import { addRestaurant, getUsersByRole, updateRestaurantApplicationStatus } from "@/data/db";
import type { Restaurant, User, RestaurantApplication } from "@/types";
import { RestaurantForm, RestaurantFormValues } from "@/components/admin/restaurant-form";
import { Loader2, ShieldAlert, ArrowLeft, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function NewRestaurantPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [owners, setOwners] = useState<User[]>([]);
  const [supportManagers, setSupportManagers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [predefinedOwnerId, setPredefinedOwnerId] = useState<string | null>(null);
  const [defaultValues, setDefaultValues] = useState<Partial<Restaurant> | undefined>(undefined);

  useEffect(() => {
    const ownerIdFromParams = searchParams.get('ownerId');
    const appIdFromParams = searchParams.get('applicationId');
    
    if (ownerIdFromParams) {
        setPredefinedOwnerId(ownerIdFromParams);
    }
    if (appIdFromParams) {
        setApplicationId(appIdFromParams);
    }

    // Pre-populate form from URL search params
    const appData: Partial<Restaurant> & {ownerId?: string} = {
        name: searchParams.get('restaurantName') || '',
        cuisine: searchParams.get('cuisineType') || '',
        contactEmail: searchParams.get('email') || '',
        contactPhone: searchParams.get('phone') || '',
        address: searchParams.get('city') || '', // Using city as the start of an address
        verificationStatus: 'pending', // Start as pending, admin can change
        isActive: true,
        ownerId: ownerIdFromParams || undefined,
        logoUrl: searchParams.get('logoUrl') || '',
        bannerUrl: searchParams.get('bannerUrl') || '',
    };

    if(appData.name) {
        setDefaultValues(appData);
    }
  }, [searchParams]);


  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/restaurants/new");
      } else if (!isAdmin) {
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router, isAdmin]);

  useEffect(() => {
    async function fetchUsers() {
      if (isAdmin) {
        setLoadingUsers(true);
        try {
          const [ownerUsers, adminUsers] = await Promise.all([
            getUsersByRole('restaurant'),
            getUsersByRole('admin'),
          ]);
          setOwners(ownerUsers);
          setSupportManagers(adminUsers);
        } catch (error) {
          toast({ title: "Failed to load users", description: "Could not fetch potential owners and managers.", variant: "destructive"});
        } finally {
          setLoadingUsers(false);
        }
      }
    }
    fetchUsers();
  }, [isAdmin, toast]);

  const handleSubmit = async (data: RestaurantFormValues) => {
    setIsSubmitting(true);
    
    const owner = owners.find(o => o.uid === data.ownerId);
    // If a predefined owner ID was passed, and they're not in the list yet, we trust the ID.
    if (!owner && !predefinedOwnerId) {
        toast({ title: "Owner not found", description: "The selected owner ID is invalid.", variant: "destructive" });
        setIsSubmitting(false);
        return;
    }
    
    const supportManager = supportManagers.find(m => m.uid === data.supportManagerId);

    const restaurantData: Omit<Restaurant, 'id'> = {
        ...data,
        rating: 0,
        menu: [],
        supportManagerName: supportManager?.fullName || "",
        createdAt: new Date(),
        updatedAt: new Date(),
    };
    
    try {
      const newRestaurant = await addRestaurant(restaurantData);
      
      // If this came from an application that we just approved.
      if (applicationId) {
         // The status update now happens when the user is created, but this is a fallback.
         // await updateRestaurantApplicationStatus(applicationId, 'approved');
      }

      toast({
        title: "Restaurant Added!",
        description: `${data.name} has been added and is ready for final configuration.`,
        variant: "default",
      });
      router.push(`/admin/restaurants/${newRestaurant.id}/edit`);
    } catch (error: any) {
      toast({
        title: "Failed to Add Restaurant",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || loadingUsers) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <Button variant="outline" onClick={() => router.push('/admin/restaurants')} className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Restaurant List
      </Button>
      <Card className="max-w-4xl mx-auto shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-headline flex items-center gap-2">
            <Store className="h-7 w-7 text-primary" /> Add New Restaurant
          </CardTitle>
          <CardDescription>Fill in the details for the new restaurant. It will be set to "Pending" for review.</CardDescription>
        </CardHeader>
        <CardContent>
          <RestaurantForm 
            onSubmit={handleSubmit} 
            isSubmitting={isSubmitting} 
            owners={owners}
            supportManagers={supportManagers}
            defaultValues={defaultValues}
            predefinedOwnerId={predefinedOwnerId}
          />
        </CardContent>
      </Card>
    </div>
  );
}
