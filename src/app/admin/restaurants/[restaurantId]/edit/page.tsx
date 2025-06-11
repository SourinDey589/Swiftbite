
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter, useParams } from "next/navigation";
import { getRestaurantById, updateRestaurant } from "@/data/db";
import type { Restaurant, MenuItem as MenuItemType } from "@/types";
import { RestaurantForm } from "@/components/admin/restaurant-form";
import { MenuItemForm, type MenuItemFormValues } from "@/components/admin/menu-item-form";
import { Loader2, ShieldAlert, ArrowLeft, Store, Utensils, PlusCircle, Edit2, Trash2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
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


export default function EditRestaurantPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const restaurantId = params.restaurantId as string;
  const { toast } = useToast();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(true);
  const [isSubmittingRestaurant, setIsSubmittingRestaurant] = useState(false);
  
  // Menu Item States
  const [isSubmittingMenuItem, setIsSubmittingMenuItem] = useState(false);
  const [isAddMenuItemDialogOpen, setIsAddMenuItemDialogOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItemType | null>(null);
  const [isEditMenuItemDialogOpen, setIsEditMenuItemDialogOpen] = useState(false);
  const [menuItemToDelete, setMenuItemToDelete] = useState<MenuItemType | null>(null);
  const [isDeleteMenuItemDialogOpen, setIsDeleteMenuItemDialogOpen] = useState(false);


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
          toast({ title: "Failed to load restaurant data", description: String(error.message), variant: "destructive" });
        } finally {
          setLoadingRestaurant(false);
        }
      };
      fetchRestaurant();
    }
  }, [adminUser, restaurantId, router, toast]);

  const handleRestaurantSubmit = async (data: Omit<Restaurant, 'id' | 'menu' | 'rating'>) => {
    if (!restaurant) return;
    setIsSubmittingRestaurant(true);
    console.log(`[EditRestaurantPage] Attempting to update restaurant ${restaurantId} with data:`, data);
    try {
      await updateRestaurant(restaurantId, data);
      toast({
        title: "Restaurant Updated!",
        description: `${data.name} has been successfully updated.`,
        variant: "default",
      });
      setRestaurant(prev => prev ? {...prev, ...data} : null);
    } catch (error: any) {
      console.error(`[EditRestaurantPage] Failed to update restaurant ${restaurantId}:`, error.message, error.stack, error);
      toast({
        title: "Failed to Update Restaurant",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingRestaurant(false);
    }
  };

  const handleAddNewMenuItem = async (menuItemData: MenuItemFormValues) => {
    if (!restaurant) return;
    setIsSubmittingMenuItem(true);
    console.log("[EditRestaurantPage] Attempting to add new menu item:", menuItemData);

    const newMenuItem: MenuItemType = {
      ...menuItemData,
      id: `menu-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`, 
      restaurantId: restaurant.id,
    };

    const updatedMenu = [...(restaurant.menu || []), newMenuItem];
    
    try {
      await updateRestaurant(restaurant.id, { menu: updatedMenu });
      setRestaurant(prev => prev ? {...prev, menu: updatedMenu} : null);
      toast({
        title: "Menu Item Added!",
        description: `${newMenuItem.name} has been added to ${restaurant.name}'s menu.`,
        variant: "default",
      });
      setIsAddMenuItemDialogOpen(false); 
    } catch (error: any) {
      console.error("[EditRestaurantPage] Failed to add menu item:", error.message, error.stack, error);
      toast({
        title: "Failed to Add Menu Item",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingMenuItem(false);
    }
  };

  const handleOpenEditMenuItemDialog = (item: MenuItemType) => {
    setEditingMenuItem(item);
    setIsEditMenuItemDialogOpen(true);
  };

  const handleUpdateMenuItem = async (updatedItemData: MenuItemFormValues) => {
    if (!restaurant || !editingMenuItem) return;
    setIsSubmittingMenuItem(true);
    console.log("[EditRestaurantPage] Attempting to update menu item:", editingMenuItem.id, "with data:", updatedItemData);

    const updatedMenu = (restaurant.menu || []).map(item => 
      item.id === editingMenuItem.id 
        ? { ...item, ...updatedItemData } // Spread existing item to keep restaurantId, then spread updated form data
        : item
    );

    try {
      await updateRestaurant(restaurant.id, { menu: updatedMenu });
      setRestaurant(prev => prev ? {...prev, menu: updatedMenu} : null);
      toast({
        title: "Menu Item Updated!",
        description: `${updatedItemData.name} has been successfully updated.`,
        variant: "default",
      });
      setIsEditMenuItemDialogOpen(false);
      setEditingMenuItem(null);
    } catch (error: any) {
      console.error("[EditRestaurantPage] Failed to update menu item:", error.message, error.stack, error);
      toast({
        title: "Failed to Update Menu Item",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingMenuItem(false);
    }
  };
  
  const handleOpenDeleteMenuItemDialog = (item: MenuItemType) => {
    setMenuItemToDelete(item);
    setIsDeleteMenuItemDialogOpen(true);
  };

  const confirmDeleteMenuItem = async () => {
    if (!restaurant || !menuItemToDelete) return;
    console.log("[EditRestaurantPage] Attempting to delete menu item:", menuItemToDelete.id);

    const updatedMenu = (restaurant.menu || []).filter(item => item.id !== menuItemToDelete.id);

    try {
      await updateRestaurant(restaurant.id, { menu: updatedMenu });
      setRestaurant(prev => prev ? {...prev, menu: updatedMenu} : null);
      toast({
        title: "Menu Item Deleted!",
        description: `${menuItemToDelete.name} has been removed from the menu.`,
        variant: "default",
      });
      setIsDeleteMenuItemDialogOpen(false);
      setMenuItemToDelete(null);
    } catch (error: any) {
      console.error("[EditRestaurantPage] Failed to delete menu item:", error.message, error.stack, error);
      toast({
        title: "Failed to Delete Menu Item",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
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
      
      <Card className="max-w-3xl mx-auto shadow-xl mb-8">
        <CardHeader>
          <CardTitle className="text-2xl font-headline flex items-center gap-2">
            <Store className="h-7 w-7 text-primary" /> Edit Restaurant Details
          </CardTitle>
          <CardDescription>Modify the core details for {restaurant?.name}. Menu items are managed below.</CardDescription>
        </CardHeader>
        <CardContent>
          {restaurant && (
            <RestaurantForm 
              onSubmit={handleRestaurantSubmit} 
              isSubmitting={isSubmittingRestaurant} 
              defaultValues={restaurant}
            />
          )}
        </CardContent>
      </Card>

      <Separator className="my-10" />

      {/* Manage Menu Items Card */}
      <Card className="max-w-4xl mx-auto shadow-xl">
        <CardHeader className="flex flex-row justify-between items-center">
            <div>
                <CardTitle className="text-2xl font-headline flex items-center gap-2">
                    <ShoppingBag className="h-7 w-7 text-primary" /> Manage Menu Items
                </CardTitle>
                <CardDescription>Add, edit, or remove menu items for {restaurant?.name}.</CardDescription>
            </div>
            <Dialog open={isAddMenuItemDialogOpen} onOpenChange={setIsAddMenuItemDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="default" size="sm">
                    <PlusCircle className="mr-2 h-4 w-4" /> Add New Menu Item
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[525px]">
                <DialogHeader>
                  <DialogTitle className="font-headline text-xl">Add New Menu Item</DialogTitle>
                  <DialogDescription>
                    Fill in the details for the new item on {restaurant?.name}'s menu.
                  </DialogDescription>
                </DialogHeader>
                <MenuItemForm 
                  onSubmit={handleAddNewMenuItem} 
                  isSubmitting={isSubmittingMenuItem}
                  onClose={() => setIsAddMenuItemDialogOpen(false)}
                  mode="add"
                />
              </DialogContent>
            </Dialog>
        </CardHeader>
        <CardContent>
          {(restaurant?.menu && restaurant.menu.length > 0) ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[70px]">Image</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right w-[180px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {restaurant.menu.map((item: MenuItemType) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Image 
                          src={item.imageUrl || "https://placehold.co/100x100.png"} 
                          alt={item.name}
                          width={50}
                          height={50}
                          className="rounded-md object-cover aspect-square"
                          data-ai-hint={item['data-ai-hint'] || 'food item'}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell><Badge variant="secondary">{item.category}</Badge></TableCell>
                      <TableCell>${item.price.toFixed(2)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground truncate max-w-xs">{item.description}</TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button variant="outline" size="sm" className="hover:border-primary" onClick={() => handleOpenEditMenuItemDialog(item)}>
                            <Edit2 className="h-3 w-3 mr-1 md:mr-1.5" /> <span className="hidden md:inline">Edit</span>
                        </Button>
                        <Button variant="destructive" size="sm" className="hover:bg-destructive/80" onClick={() => handleOpenDeleteMenuItemDialog(item)}>
                          <Trash2 className="h-3 w-3 mr-1 md:mr-1.5" /> <span className="hidden md:inline">Delete</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8">
              <Utensils className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No menu items found for this restaurant yet.</p>
              <p className="text-xs text-muted-foreground mt-1">Click "Add New Menu Item" to start building the menu.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Menu Item Dialog */}
      <Dialog open={isEditMenuItemDialogOpen} onOpenChange={(open) => { setIsEditMenuItemDialogOpen(open); if (!open) setEditingMenuItem(null); }}>
        <DialogContent className="sm:max-w-[525px]">
          <DialogHeader>
            <DialogTitle className="font-headline text-xl">Edit Menu Item</DialogTitle>
            <DialogDescription>
              Modify the details for {editingMenuItem?.name} on {restaurant?.name}'s menu.
            </DialogDescription>
          </DialogHeader>
          {editingMenuItem && (
            <MenuItemForm 
              onSubmit={handleUpdateMenuItem} 
              isSubmitting={isSubmittingMenuItem}
              defaultValues={editingMenuItem}
              onClose={() => { setIsEditMenuItemDialogOpen(false); setEditingMenuItem(null);}}
              mode="edit"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Menu Item Alert Dialog */}
      <AlertDialog open={isDeleteMenuItemDialogOpen} onOpenChange={setIsDeleteMenuItemDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the menu item
              "{menuItemToDelete?.name}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setMenuItemToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteMenuItem}>
              Yes, delete item
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
