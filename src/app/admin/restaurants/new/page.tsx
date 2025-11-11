
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter, useSearchParams } from "next/navigation";
import { addRestaurant, getUsersByRole, getApplicationById, updateRestaurantApplicationStatus, approveApplicationAndCreateRestaurant } from "@/data/db";
import type { Restaurant, User, RestaurantApplication } from "@/types";
import { RestaurantForm, RestaurantFormValues } from "@/components/admin/restaurant-form";
import { Loader2, ShieldAlert, ArrowLeft, Store, XCircle, Save, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useFirestore } from "@/firebase";

export default function NewRestaurantPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const firestore = useFirestore();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [owners, setOwners] = useState<User[]>([]); // For manual add flow
  const [supportManagers, setSupportManagers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  
  const applicationId = searchParams.get('applicationId');
  const [application, setApplication] = useState<RestaurantApplication | null>(null);
  const [defaultValues, setDefaultValues] = useState<Partial<RestaurantFormValues> | undefined>(undefined);

  const isApprovalFlow = !!applicationId;
  const formId = "restaurant-form";

  useEffect(() => {
    if (isAdmin && firestore) {
      const fetchPageData = async () => {
        setLoadingUsers(true);
        try {
          // Only fetch users needed for the form (owners for manual add, admins for support manager)
          const [ownerUsers, adminUsers] = await Promise.all([
            getUsersByRole(firestore, 'restaurant'),
            getUsersByRole(firestore, 'admin')
          ]);
          setOwners(ownerUsers);
          setSupportManagers(adminUsers);
          
          if (applicationId) {
            const fetchedApp = await getApplicationById(firestore, applicationId);
            if (fetchedApp && fetchedApp.status === 'pending') {
              setApplication(fetchedApp);
              // Pre-fill form with application data
              const appData: Partial<RestaurantFormValues> = {
                name: fetchedApp.restaurantName,
                cuisine: fetchedApp.cuisineType,
                contactEmail: fetchedApp.email,
                contactPhone: fetchedApp.phone,
                address: fetchedApp.address,
                fssaiLicense: fetchedApp.fssaiLicenseNumber,
                logoUrl: fetchedApp.logoUrl || '',
                bannerUrl: fetchedApp.bannerUrl || '',
                verificationStatus: 'approved', // Pre-set to approved for the form
                isActive: true,
                deliveryTime: '25-35 min', // Default value
                openingHours: '09:00', // Default value
                closingHours: '22:00', // Default value
              };
              setDefaultValues(appData);
            } else {
              toast({ title: "Application not found or already processed", variant: "destructive" });
              router.push('/admin/restaurants');
            }
          }
        } catch (error) {
           toast({ title: "Failed to load page data", description: "Could not fetch users or application data.", variant: "destructive" });
        } finally {
            setLoadingUsers(false);
        }
      };
      fetchPageData();
    }
  }, [isAdmin, applicationId, router, toast, firestore]);


  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace(`/login?redirect=/admin/restaurants/new${applicationId ? `?applicationId=${applicationId}` : ''}`);
      } else if (!isAdmin) {
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router, isAdmin, applicationId]);

  const handleSubmit = async (formValues: RestaurantFormValues) => {
    setIsSubmitting(true);
    if (!firestore) {
      toast({ title: "Firestore not available", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }
    try {
      if (isApprovalFlow && application) {
        // --- APPROVAL FLOW (AUTOMATED USER HANDLING) ---
        const restaurantDataForDb: Omit<Restaurant, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
          name: formValues.name,
          cuisine: formValues.cuisine,
          deliveryTime: formValues.deliveryTime,
          address: formValues.address,
          contactPhone: formValues.contactPhone,
          contactEmail: formValues.contactEmail,
          logoUrl: formValues.logoUrl || `https://placehold.co/100x100.png`,
          bannerUrl: formValues.bannerUrl || `https://placehold.co/400x200.png`,
          'data-ai-hint': formValues['data-ai-hint'],
          latitude: formValues.latitude ? Number(formValues.latitude) : undefined,
          longitude: formValues.longitude ? Number(formValues.longitude) : undefined,
          openingHours: formValues.openingHours,
          closingHours: formValues.closingHours,
          verificationStatus: 'approved',
          isActive: formValues.isActive,
          supportManagerId: formValues.supportManagerId,
          supportManagerName: supportManagers.find(m => m.uid === formValues.supportManagerId)?.fullName || "",
          fssaiLicense: formValues.fssaiLicense,
          rating: 0,
          menu: [],
          tables: [],
        };
        
        const newRestaurant = await approveApplicationAndCreateRestaurant(
          firestore,
          application,
          restaurantDataForDb
        );
        
        toast({
          title: "Restaurant Approved & Created!",
          description: `${newRestaurant.name} is now live.`,
          variant: "default",
        });
        router.push(`/admin/restaurants/${newRestaurant.id}/edit`);

      } else {
        // --- MANUAL ADD FLOW ---
        if (!formValues.ownerId) {
          toast({ title: "Owner Required", description: "Please select an owner for the new restaurant.", variant: "destructive" });
          setIsSubmitting(false);
          return;
        }
        
        const supportManager = supportManagers.find(m => m.uid === formValues.supportManagerId);

        const restaurantData: Omit<Restaurant, 'id'> = {
          ...formValues,
          latitude: formValues.latitude ? Number(formValues.latitude) : undefined,
          longitude: formValues.longitude ? Number(formValues.longitude) : undefined,
          ownerId: formValues.ownerId!,
          rating: 0,
          menu: [],
          tables: [],
          supportManagerName: supportManager?.fullName || "",
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        
        const newRestaurant = await addRestaurant(firestore, restaurantData);
        
        toast({
          title: "Restaurant Added!",
          description: `${formValues.name} has been added. You can now configure its menu.`,
          variant: "default",
        });
        router.push(`/admin/restaurants/${newRestaurant.id}/edit`);
      }
    } catch (error: any) {
        console.error("Approval or Add failed:", error);
        toast({ title: "Operation Failed", description: error.message, variant: "destructive", duration: 10000 });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const handleRejectApplication = async () => {
    if (!application?.id || !firestore) return;
    setIsRejecting(true);
    try {
      await updateRestaurantApplicationStatus(firestore, application.id, 'rejected');
      toast({
        title: "Application Rejected",
        description: `The application for ${application.restaurantName} has been successfully rejected.`,
        variant: "default",
      });
      router.push('/admin/restaurants');
    } catch (error: any) {
      toast({ title: "Failed to Reject Application", description: error.message, variant: "destructive" });
      setIsRejecting(false);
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
            <Store className="h-7 w-7 text-primary" /> 
            {isApprovalFlow ? "Review Application" : "Add New Restaurant"}
          </CardTitle>
          <CardDescription>
            {isApprovalFlow 
              ? `Review the details for "${application?.restaurantName}". Upon approval, a user account will be created or updated for the applicant.`
              : 'Fill in the details for the new restaurant and assign an owner.'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
           {isApprovalFlow && application && (
              <Card className="mb-6 bg-muted/50 p-4 border-l-4 border-primary">
                <CardTitle className="text-base font-semibold mb-2">Applicant Details (Read-only)</CardTitle>
                <div className="text-sm text-muted-foreground grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-1">
                  <p><strong>Name:</strong> {application.ownerName}</p>
                  <p><strong>Email:</strong> {application.email}</p>
                  <p><strong>Phone:</strong> {application.phone}</p>
                </div>
              </Card>
           )}
          <RestaurantForm 
            id={formId}
            onSubmit={handleSubmit} 
            isSubmitting={isSubmitting} 
            owners={owners}
            supportManagers={supportManagers}
            defaultValues={defaultValues}
            isApprovalFlow={isApprovalFlow}
            hideSubmitButton // Hide the form's own submit button
          />
        </CardContent>

        <CardFooter className="flex justify-end items-center border-t pt-6">
          {isApprovalFlow ? (
            <div className="flex gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={isRejecting || isSubmitting}>
                    {isRejecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}
                    Reject Application
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action will permanently reject the application for "{application?.restaurantName}". This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleRejectApplication} className="bg-destructive hover:bg-destructive/90">
                      Yes, Reject
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button
                form={formId} // Link this button to the form
                type="submit"
                disabled={isSubmitting || isRejecting}
              >
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <UserCheck className="mr-2 h-4 w-4" />
                )}
                Approve & Create Restaurant
              </Button>
            </div>
          ) : (
            // Button for the manual creation flow
            <Button
              form={formId}
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Create Restaurant
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
