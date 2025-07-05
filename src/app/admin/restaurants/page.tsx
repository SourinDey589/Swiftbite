
"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { getRestaurants, updateRestaurantStatus } from "@/data/db";
import type { Restaurant, VerificationStatus } from "@/types";
import { Loader2, ShieldAlert, Store, PlusCircle, Search, CheckCircle, XCircle, Clock } from "lucide-react";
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

type ActionType = 'approve' | 'reject';

export default function RestaurantManagementPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionDialog, setActionDialog] = useState<{ open: boolean; restaurant: Restaurant | null; type: ActionType | null }>({ open: false, restaurant: null, type: null });

  const fetchRestaurants = useCallback(async () => {
    setLoadingRestaurants(true);
    try {
      const allRestaurants = await getRestaurants();
      setRestaurants(allRestaurants.sort((a, b) => (a.createdAt && b.createdAt) ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() : a.name.localeCompare(b.name)));
    } catch (error: any) {
      toast({ title: "Failed to load restaurants", description: String(error), variant: "destructive" });
    } finally {
      setLoadingRestaurants(false);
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
      fetchRestaurants();
    }
  }, [isAdmin, fetchRestaurants]);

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
      fetchRestaurants();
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
  
  const renderRestaurantTable = (data: Restaurant[]) => {
    if (loadingRestaurants) {
      return (
        <div className="flex justify-center items-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      );
    }
    if (data.length === 0) {
      return (
        <p className="text-center text-muted-foreground py-10">
          No restaurants found in this category.
        </p>
      );
    }
    return (
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">Logo</TableHead>
              <TableHead>Name & Cuisine</TableHead>
              <TableHead>Owner ID</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((restaurant) => (
              <TableRow key={restaurant.id}>
                <TableCell>
                  <Image 
                    src={restaurant.logoUrl || "https://placehold.co/100x100.png"} 
                    alt={restaurant.name}
                    width={60}
                    height={60}
                    className="rounded-md object-cover aspect-square"
                  />
                </TableCell>
                <TableCell>
                  <div className="font-medium">{restaurant.name}</div>
                  <div className="text-xs text-muted-foreground">{restaurant.cuisine}</div>
                </TableCell>
                <TableCell className="font-mono text-xs">{restaurant.ownerId || 'N/A'}</TableCell>
                <TableCell>
                  <Badge variant={restaurant.verificationStatus === 'approved' ? 'default' : restaurant.verificationStatus === 'pending' ? 'secondary' : 'destructive'} className="capitalize">
                    {restaurant.verificationStatus}
                  </Badge>
                </TableCell>
                <TableCell className="text-right space-x-2">
                  {restaurant.verificationStatus === 'pending' && (
                    <>
                      <Button variant="outline" size="sm" className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700" onClick={() => setActionDialog({ open: true, restaurant, type: 'approve' })}>
                        <CheckCircle className="h-4 w-4 mr-1"/> Approve
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => setActionDialog({ open: true, restaurant, type: 'reject' })}>
                        <XCircle className="h-4 w-4 mr-1"/> Reject
                      </Button>
                    </>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/admin/restaurants/${restaurant.id}/edit`}>Edit</Link>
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
    r.ownerId.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const pendingRestaurants = filteredRestaurants.filter(r => r.verificationStatus === 'pending');
  const approvedRestaurants = filteredRestaurants.filter(r => r.verificationStatus === 'approved');
  const rejectedRestaurants = filteredRestaurants.filter(r => r.verificationStatus === 'rejected');

  if (authLoading || (isLoggedIn && !isAdmin && loadingRestaurants)) {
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
              placeholder="Search by name, cuisine, or owner ID..." 
              className="w-full md:w-1/3 pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="pending">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pending">Pending Review <Badge variant="secondary" className="ml-2">{pendingRestaurants.length}</Badge></TabsTrigger>
              <TabsTrigger value="approved">Approved <Badge variant="secondary" className="ml-2">{approvedRestaurants.length}</Badge></TabsTrigger>
              <TabsTrigger value="rejected">Rejected <Badge variant="secondary" className="ml-2">{rejectedRestaurants.length}</Badge></TabsTrigger>
            </TabsList>
            <TabsContent value="pending" className="mt-4">
              {renderRestaurantTable(pendingRestaurants)}
            </TabsContent>
            <TabsContent value="approved" className="mt-4">
              {renderRestaurantTable(approvedRestaurants)}
            </TabsContent>
            <TabsContent value="rejected" className="mt-4">
              {renderRestaurantTable(rejectedRestaurants)}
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
    </div>
  );
}
