
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter, useSearchParams } from "next/navigation";
import { addRestaurant, getUsersByRole, getApplicationById, updateRestaurantApplicationStatus, approveApplicationAndCreateRestaurant, getAllUsers } from "@/data/db";
import type { Restaurant, User, RestaurantApplication } from "@/types";
import { RestaurantForm, RestaurantFormValues } from "@/components/admin/restaurant-form";
import { Loader2, ShieldAlert, ArrowLeft, Store, XCircle, Save, UserPlus, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export default function NewRestaurantPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [supportManagers, setSupportManagers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  
  const applicationId = searchParams.get('applicationId');
  const [application, setApplication] = useState<RestaurantApplication | null>(null);
  const [defaultValues, setDefaultValues] = useState<Partial<RestaurantFormValues> | undefined>(undefined);
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>('');

  const isApprovalFlow = !!applicationId;
  const approvalFormId = "approval-form";

  useEffect(() => {
    if (isAdmin) {
      const fetchPageData = async () => {
        setLoadingUsers(true);
        try {
          const [fetchedUsers, adminUsers] = await Promise.all([
            getAllUsers(),
            getUsersByRole('admin')
          ]);
          setAllUsers(fetchedUsers);
          setSupportManagers(adminUsers);
          
          if (applicationId) {
            const fetchedApp = await getApplicationById(applicationId);
            if (fetchedApp) {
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
                verificationStatus: 'approved',
                isActive: true,
                deliveryTime: '25-35 min',
                openingHours: '09:00',
                closingHours: '22:00',
              };
              setDefaultValues(appData);

              // Attempt to pre-select user if their email matches
              const matchingUser = fetchedUsers.find(u => u.email === fetchedApp.email);
              if (matchingUser) {
                setSelectedOwnerId(matchingUser.uid);
              }

            } else {
              toast({ title: "Application not found", variant: "destructive" });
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

  const handleSubmit = async (formValues: RestaurantFormValues) => {
    setIsSubmitting(true);
    try {
      if (isApprovalFlow && application) {
        // --- APPROVAL FLOW ---
        if (!selectedOwnerId) {
          toast({ title: "Owner Required", description: "Please assign an owner to the restaurant before approving.", variant: "destructive" });
          setIsSubmitting(false);
          return;
        }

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
          application,
          restaurantDataForDb,
          selectedOwnerId
        );
        
        toast({
          title: "Restaurant Approved & Created!",
          description: `${newRestaurant.name} is now live and assigned to the selected owner.`,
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
        
        const newRestaurant = await addRestaurant(restaurantData);
        
        toast({
          title: "Restaurant Added!",
          description: `${formValues.name} has been added. You can now configure its menu.`,
          variant: "default",
        });
        router.push(`/admin/restaurants/${newRestaurant.id}/edit`);
      }
    } catch (error: any) {
        console.error("Approval or Add failed:", error);
        toast({ title: "Operation Failed", description: error.message, variant: "destructive" });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const handleRejectApplication = async () => {
    if (!application?.id) return;
    setIsRejecting(true);
    try {
      await updateRestaurantApplicationStatus(application.id, 'rejected');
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
            {isApprovalFlow ? "Review & Approve Application" : "Add New Restaurant"}
          </CardTitle>
          <CardDescription>
            {isApprovalFlow 
              ? `Review the details for "${application?.restaurantName || 'the application'}" and approve to create the restaurant.`
              : 'Fill in the details for the new restaurant.'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
           {isApprovalFlow && application && (
              <Card className="mb-6 bg-muted/50 p-4 border-l-4 border-primary">
                <div className="grid md:grid-cols-2 gap-x-6 gap-y-4">
                  <div>
                    <CardTitle className="text-base font-semibold mb-2">Applicant Details (Read-only)</CardTitle>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p><strong>Name:</strong> {application.ownerName}</p>
                      <p><strong>Email:</strong> {application.email}</p>
                      <p><strong>Phone:</strong> {application.phone}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                     <Label htmlFor="owner-select" className="font-semibold text-base">Assign Restaurant Owner</Label>
                      <Select value={selectedOwnerId} onValueChange={setSelectedOwnerId}>
                        <SelectTrigger id="owner-select">
                          <SelectValue placeholder="Select an owner from existing users..." />
                        </SelectTrigger>
                        <SelectContent>
                          {allUsers.map(u => (
                            <SelectItem key={u.uid} value={u.uid}>{u.fullName || u.email} ({u.role})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">If the applicant is not in the list, create a new user first.</p>
                  </div>
                </div>
              </Card>
           )}
          <RestaurantForm 
            id={approvalFormId}
            onSubmit={handleSubmit} 
            isSubmitting={isSubmitting} 
            owners={allUsers}
            supportManagers={supportManagers}
            defaultValues={defaultValues}
            isApprovalFlow={isApprovalFlow}
            hideSubmitButton={isApprovalFlow}
          />
        </CardContent>

        {isApprovalFlow && (
          <CardFooter className="flex justify-between items-center border-t pt-6">
             <Button variant="outline" onClick={() => router.push('/admin/users/new')}><UserPlus className="mr-2 h-4 w-4" /> Create New User</Button>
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
                form={approvalFormId}
                type="submit"
                disabled={isSubmitting || isRejecting || !selectedOwnerId}
              >
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <UserCheck className="mr-2 h-4 w-4" />
                )}
                Approve &amp; Assign
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
