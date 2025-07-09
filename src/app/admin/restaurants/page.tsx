
"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { getRestaurants, updateRestaurantStatus, getPendingRestaurantApplications, updateRestaurantApplicationStatus, getAllUsers, approveApplicationAndCreateRestaurant } from "@/data/db";
import type { Restaurant, VerificationStatus, RestaurantApplication, User } from "@/types";
import { Loader2, ShieldAlert, Store, PlusCircle, Search, CheckCircle, XCircle, Clock, Mail, Phone, Home, Utensils, Edit } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";


type ActionType = 'approve' | 'reject';

export default function RestaurantManagementPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [applications, setApplications] = useState<RestaurantApplication[]>([]);
  const [loadingApplications, setLoadingApplications] = useState(true);

  const [actionDialog, setActionDialog] = useState<{ open: boolean; restaurant: Restaurant | null; type: ActionType | null }>({ open: false, restaurant: null, type: null });
  const [rejectAppDialog, setRejectAppDialog] = useState<{ open: boolean; application: RestaurantApplication | null; }>({ open: false, application: null });
  const [approveAppDialog, setApproveAppDialog] = useState<{ open: boolean; application: RestaurantApplication | null; }>({ open: false, application: null });

  const fetchAllData = useCallback(async () => {
    setLoadingData(true);
    setLoadingApplications(true);
    try {
      const [allRestaurants, pendingApps, allUsers] = await Promise.all([
        getRestaurants(),
        getPendingRestaurantApplications(),
        getAllUsers(),
      ]);

      setRestaurants(allRestaurants.sort((a, b) => (a.createdAt && b.createdAt) ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() : a.name.localeCompare(b.name)));
      setUsers(allUsers);
      setApplications(pendingApps.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    
    } catch (error: any) {
      toast({ title: "Failed to load page data", description: String(error), variant: "destructive" });
    } finally {
      setLoadingData(false);
      setLoadingApplications(false);
    }
  }, [toast]);
  
  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/restaurants");
      } else if (!isAdmin) {
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router, isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      fetchAllData();
    }
  }, [isAdmin, fetchAllData]);

  const userMap = useMemo(() => {
    return users.reduce((acc, user) => {
      acc[user.uid] = user.fullName || user.email || 'Unknown';
      return acc;
    }, {} as Record<string, string>);
  }, [users]);

  const handleActionConfirm = async () => {
    if (!actionDialog.restaurant || !actionDialog.type) return;

    const { restaurant, type } = actionDialog;
    const newStatus: VerificationStatus = type === 'approve' ? 'approved' : 'rejected';
    
    try {
      await updateRestaurantStatus(restaurant.id, newStatus);
      toast({
        title: `Restaurant ${type === 'approve' ? 'Approved' : 'Rejected'}`,
        description: `${restaurant.name} has been successfully updated.`,
        variant: "default",
      });
      fetchAllData(); // Refetch to update the list
    } catch (error: any) {
      toast({
        title: `Failed to ${type} Restaurant`,
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setActionDialog({ open: false, restaurant: null, type: null });
    }
  };

  const createReviewUrl = (application: RestaurantApplication): string => {
    const params = new URLSearchParams({
      applicationId: application.id!,
    });
    return `/admin/restaurants/new?${params.toString()}`;
  };

  const handleApproveApplication = async () => {
    if (!approveAppDialog.application) return;
    const { application } = approveAppDialog;

    try {
        const restaurantDataForDb: Omit<Restaurant, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
          name: application.restaurantName,
          cuisine: application.cuisineType,
          deliveryTime: '25-35 min',
          address: application.address,
          contactPhone: application.phone,
          contactEmail: application.email,
          logoUrl: application.logoUrl || `https://placehold.co/100x100.png`,
          bannerUrl: application.bannerUrl || `https://placehold.co/400x200.png`,
          'data-ai-hint': application.cuisineType.toLowerCase(),
          latitude: undefined,
          longitude: undefined,
          openingHours: '09:00',
          closingHours: '22:00',
          verificationStatus: 'approved',
          isActive: true,
          supportManagerId: "",
          supportManagerName: "",
          fssaiLicense: application.fssaiLicenseNumber,
          rating: 0,
          menu: [],
          tables: [],
        };

        const newRestaurant = await approveApplicationAndCreateRestaurant(application, restaurantDataForDb);
        
        toast({
          title: "Restaurant Approved!",
          description: `${newRestaurant.name} is now live and can be edited further.`,
          variant: "default",
        });
        fetchAllData();
    } catch (error: any) {
        toast({ title: "Failed to Approve Application", description: error.message, variant: "destructive" });
    } finally {
        setApproveAppDialog({ open: false, application: null });
    }
  };

  const handleRejectApplication = async () => {
    if (!rejectAppDialog.application) return;
    const { application } = rejectAppDialog;
    try {
        await updateRestaurantApplicationStatus(application.id!, 'rejected');
        toast({
            title: "Application Rejected",
            description: `The application for ${application.restaurantName} has been rejected.`,
            variant: "default",
        });
        fetchAllData(); // Refetch applications
    } catch (error: any) {
        toast({ title: "Failed to Reject Application", description: error.message, variant: "destructive" });
    } finally {
        setRejectAppDialog({ open: false, application: null });
    }
  };
  
  const renderRestaurantTable = (data: Restaurant[], status: VerificationStatus) => {
    if (loadingData) return <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
    if (data.length === 0) return <p className="text-center text-muted-foreground py-10">No restaurants found in this category.</p>;

    return (
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">Logo</TableHead>
              <TableHead>Name & Cuisine</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((restaurant) => (
              <TableRow key={restaurant.id}>
                <TableCell><Image src={restaurant.logoUrl || "https://placehold.co/100x100.png"} alt={restaurant.name} width={60} height={60} className="rounded-md object-cover aspect-square"/></TableCell>
                <TableCell><div className="font-medium">{restaurant.name}</div><div className="text-xs text-muted-foreground">{restaurant.cuisine}</div></TableCell>
                <TableCell>{userMap[restaurant.ownerId] || <span className="text-xs text-muted-foreground">ID: {restaurant.ownerId.slice(0, 8)}...</span>}</TableCell>
                <TableCell><Badge variant={restaurant.verificationStatus === 'approved' ? 'default' : restaurant.verificationStatus === 'pending' ? 'secondary' : 'destructive'} className="capitalize">{restaurant.verificationStatus}</Badge></TableCell>
                <TableCell className="text-right space-x-2">
                  {restaurant.verificationStatus === 'pending' && (
                    <>
                      <Button variant="outline" size="sm" className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700" onClick={() => setActionDialog({ open: true, restaurant, type: 'approve' })}><CheckCircle className="h-4 w-4 mr-1"/> Approve</Button>
                      <Button variant="destructive" size="sm" onClick={() => setActionDialog({ open: true, restaurant, type: 'reject' })}><XCircle className="h-4 w-4 mr-1"/> Reject</Button>
                    </>
                  )}
                  <Button variant="outline" size="sm" asChild><Link href={`/admin/restaurants/${restaurant.id}/edit`}>Edit</Link></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };
  
  const renderApplicationsTable = (data: RestaurantApplication[]) => {
    if (loadingApplications) return <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
    if (data.length === 0) return <p className="text-center text-muted-foreground py-10">No new applications to review.</p>;

    return (
        <div className="overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Restaurant Name</TableHead>
                        <TableHead>Applicant</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map((app) => (
                        <TableRow key={app.id}>
                            <TableCell><div className="font-medium">{app.restaurantName}</div><div className="text-xs text-muted-foreground flex items-center gap-1"><Utensils className="h-3 w-3" />{app.cuisineType}</div></TableCell>
                            <TableCell>{app.ownerName}</TableCell>
                            <TableCell className="text-xs"><div className="flex items-center gap-1.5"><Mail className="h-3 w-3"/>{app.email}</div><div className="flex items-center gap-1.5"><Phone className="h-3 w-3"/>{app.phone}</div></TableCell>
                            <TableCell><div className="flex items-center gap-1.5"><Home className="h-3 w-3"/>{app.city}</div></TableCell>
                            <TableCell>{format(new Date(app.createdAt), 'PP')}</TableCell>
                            <TableCell className="text-right space-x-2">
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700"
                                  onClick={() => setApproveAppDialog({ open: true, application: app })}
                                >
                                  <CheckCircle className="h-4 w-4 mr-1"/> Approve
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  asChild
                                >
                                  <Link href={createReviewUrl(app)}>
                                    <Edit className="h-4 w-4 mr-1"/> Review
                                  </Link>
                                </Button>
                                <Button 
                                  variant="destructive" 
                                  size="sm" 
                                  onClick={() => setRejectAppDialog({open: true, application: app})}
                                >
                                  <XCircle className="h-4 w-4 mr-1"/> Reject
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
  };

  const filteredRestaurants = restaurants.filter(r => 
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.cuisine.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (r.ownerId && (userMap[r.ownerId] || '').toLowerCase().includes(searchTerm.toLowerCase()))
  );
  
  const pendingRestaurants = filteredRestaurants.filter(r => r.verificationStatus === 'pending');
  const approvedRestaurants = filteredRestaurants.filter(r => r.verificationStatus === 'approved');
  const rejectedRestaurants = filteredRestaurants.filter(r => r.verificationStatus === 'rejected');
  
  const filteredApplications = applications.filter(app => 
      app.restaurantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (authLoading || (isLoggedIn && !isAdmin && (loadingData || loadingApplications))) {
    return <div className="container flex items-center justify-center min-h-screen"><Loader2 className="h-16 w-16 animate-spin"/></div>
  }

  if (!isLoggedIn || !isAdmin) {
    return <div className="container text-center py-10"><ShieldAlert className="mx-auto h-12 w-12 text-destructive"/> <h1 className="mt-4 text-2xl font-bold">Access Denied</h1></div>
  }

  return (
    <div className="container py-8">
      <header className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline text-primary flex items-center gap-2">
            <Store className="h-8 w-8" /> Restaurant Management
          </h1>
          <p className="text-muted-foreground mt-1">Approve, view, and manage all restaurants.</p>
        </div>
        <Button asChild>
          <Link href="/admin/restaurants/new">
            <PlusCircle className="mr-2 h-4 w-4" /> Add New Restaurant
          </Link>
        </Button>
      </header>

      <Card className="shadow-lg">
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
            <Input 
              type="search" 
              placeholder="Search by name, cuisine, or owner..." 
              className="w-full md:w-1/3 pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="pending">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pending">Pending Applications <Badge variant="secondary" className="ml-2">{filteredApplications.length}</Badge></TabsTrigger>
              <TabsTrigger value="approved">Approved Restaurants <Badge variant="secondary" className="ml-2">{approvedRestaurants.length}</Badge></TabsTrigger>
              <TabsTrigger value="rejected">Rejected <Badge variant="secondary" className="ml-2">{rejectedRestaurants.length}</Badge></TabsTrigger>
            </TabsList>
            <TabsContent value="pending" className="mt-4">
              {renderApplicationsTable(filteredApplications)}
            </TabsContent>
            <TabsContent value="approved" className="mt-4">
              {renderRestaurantTable(approvedRestaurants, 'approved')}
            </TabsContent>
            <TabsContent value="rejected" className="mt-4">
              {renderRestaurantTable(rejectedRestaurants, 'rejected')}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <AlertDialog open={actionDialog.open} onOpenChange={(open) => !open && setActionDialog({ open: false, restaurant: null, type: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Action</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {actionDialog.type} the restaurant "{actionDialog.restaurant?.name}"?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleActionConfirm} className={actionDialog.type === 'reject' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}>
              Yes, {actionDialog.type}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={approveAppDialog.open} onOpenChange={(open) => !open && setApproveAppDialog({ open: false, application: null })}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>Approve this Application?</AlertDialogTitle>
                  <AlertDialogDescription>
                      This will create a new user and restaurant for "{approveAppDialog.application?.restaurantName}". The restaurant can be edited later. This action cannot be undone.
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleApproveApplication} className="bg-green-600 text-white hover:bg-green-700">Yes, Approve</AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={rejectAppDialog.open} onOpenChange={(open) => !open && setRejectAppDialog({ open: false, application: null })}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you sure you want to reject this application?</AlertDialogTitle>
                <AlertDialogDescription>
                    This will mark the application for "{rejectAppDialog.application?.restaurantName}" as rejected. This action cannot be undone.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleRejectApplication} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Yes, Reject</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
