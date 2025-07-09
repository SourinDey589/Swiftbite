
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter, useSearchParams } from "next/navigation";
import { addRestaurant, getUsersByRole, createOwnerAndApproveApplication, getApplicationById } from "@/data/db";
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
  const [loadingPageData, setLoadingPageData] = useState(true);
  
  const applicationId = searchParams.get('applicationId');
  const [application, setApplication] = useState<RestaurantApplication | null>(null);
  const [defaultValues, setDefaultValues] = useState<Partial<RestaurantFormValues> | undefined>(undefined);

  const isApprovalFlow = !!applicationId;

  useEffect(() => {
    const fetchRequiredData = async () => {
      setLoadingPageData(true);
      try {
        const [ownerUsers, adminUsers] = await Promise.all([
          getUsersByRole('restaurant'),
          getUsersByRole('admin'),
        ]);
        setOwners(ownerUsers);
        setSupportManagers(adminUsers);
        
        if (applicationId) {
          const fetchedApp = await getApplicationById(applicationId);
          if (fetchedApp) {
            setApplication(fetchedApp);
            const appData: Partial<RestaurantFormValues> = {
              name: fetchedApp.restaurantName,
              cuisine: fetchedApp.cuisineType,
              contactEmail: fetchedApp.email,
              contactPhone: fetchedApp.phone,
              address: fetchedApp.address,
              fssaiLicense: fetchedApp.fssaiLicenseNumber,
              logoUrl: fetchedApp.logoUrl || '',
              bannerUrl: fetchedApp.bannerUrl || '',
              verificationStatus: 'approved',
              isActive: true,
              deliveryTime: '25-35 min',
              openingHours: '09:00',
              closingHours: '22:00',
            };
            setDefaultValues(appData);
          } else {
            toast({ title: "Application not found", variant: "destructive" });
            router.push('/admin/restaurants');
          }
        }
      } catch (error) {
        toast({ title: "Failed to load page data", description: "Could not fetch necessary data.", variant: "destructive" });
      } finally {
        setLoadingPageData(false);
      }
    };
    
    if (isAdmin) {
      fetchRequiredData();
    }
  }, [isAdmin, applicationId, router, toast]);


  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/restaurants/new");
      } else if (!isAdmin) {
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router, isAdmin]);

  const handleSubmit = async (data: RestaurantFormValues) => {
    setIsSubmitting(true);
    
    if (isApprovalFlow && application) {
      try {
        const newOwnerId = await createOwnerAndApproveApplication(application);

        const supportManager = supportManagers.find(m => m.uid === data.supportManagerId);
        
        const restaurantData: Omit<Restaurant, 'id'> = {
          ...data,
          ownerId: newOwnerId,
          rating: 0,
          menu: [],
          supportManagerName: supportManager?.fullName || "",
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const newRestaurant = await addRestaurant(restaurantData);

        toast({
          title: "Restaurant Approved & Created!",
          description: `${data.name} is now live and ready for final configuration.`,
          variant: "default",
        });
        router.push(`/admin/restaurants/${newRestaurant.id}/edit`);

      } catch (error: any) {
        toast({ title: "Failed to Approve Restaurant", description: error.message, variant: "destructive" });
        setIsSubmitting(false);
      }
    } else {
      // Manual Add Flow
      try {
        const owner = owners.find(o => o.uid === data.ownerId);
        if (!owner) {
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
        
        const newRestaurant = await addRestaurant(restaurantData);
        
        toast({
          title: "Restaurant Added!",
          description: `${data.name} has been added and is ready for final configuration.`,
          variant: "default",
        });
        router.push(`/admin/restaurants/${newRestaurant.id}/edit`);
      } catch (error: any) {
        toast({ title: "Failed to Add Restaurant", description: error.message, variant: "destructive" });
        setIsSubmitting(false);
      }
    }
  };

  if (authLoading || loadingPageData) {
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
            <Store className="h-7 w-7 text-primary" /> 
            {isApprovalFlow ? "Review & Approve Application" : "Add New Restaurant"}
          </CardTitle>
          <CardDescription>
            {isApprovalFlow 
              ? `Review the details for "${application?.restaurantName || 'the application'}" and approve to create the restaurant.`
              : 'Fill in the details for the new restaurant. It will be set to "Pending" for review.'
            }
          </CardDescription>
           {isApprovalFlow && application && (
              <Card className="mt-4 bg-muted/50 p-4 border-l-4 border-primary">
                <CardTitle className="text-base font-semibold mb-2">Applicant Details</CardTitle>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p><strong>Name:</strong> {application.ownerName}</p>
                  <p><strong>Email:</strong> {application.email}</p>
                  <p><strong>Phone:</strong> {application.phone}</p>
                </div>
              </Card>
           )}
        </CardHeader>
        <CardContent>
          <RestaurantForm 
            onSubmit={handleSubmit} 
            isSubmitting={isSubmitting} 
            owners={owners}
            supportManagers={supportManagers}
            defaultValues={defaultValues}
            isApprovalFlow={isApprovalFlow}
          />
        </CardContent>
      </Card>
    </div>
  );
}
