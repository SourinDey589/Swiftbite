
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter, useSearchParams } from "next/navigation";
import { getRestaurantById, updateRestaurant } from "@/data/db";
import type { Restaurant, MenuItem as MenuItemType, Table as TableType } from "@/types";
import { RestaurantForm, type RestaurantFormValues } from "@/components/admin/restaurant-form";
import { MenuItemForm, type MenuItemFormValues } from "@/components/admin/menu-item-form";
import { TableForm, type TableFormValues } from "@/components/admin/table-form";
import { BulkTableForm, type BulkTableFormValues } from "@/components/restaurants/bulk-table-form";
import { Loader2, ShieldAlert, ArrowLeft, Store, Utensils, PlusCircle, Edit2, Trash2, ShoppingBag, Wand2, Armchair, Layers } from "lucide-react";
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
import { generateMenuForRestaurant } from "@/ai/flows/generate-menu-flow";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


export default function ManageRestaurantPage() {
  const { user, isLoggedIn, loading: authLoading, isRestaurantOwner } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const restaurantId = searchParams.get('restaurantId') as string;
  const { toast } = useToast();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  const [isSubmittingRestaurant, setIsSubmittingRestaurant] = useState(false);
  
  const [isSubmittingMenuItem, setIsSubmittingMenuItem] = useState(false);
  const [isAddMenuItemDialogOpen, setIsAddMenuItemDialogOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItemType | null>(null);
  const [isEditMenuItemDialogOpen, setIsEditMenuItemDialogOpen] = useState(false);
  const [menuItemToDelete, setMenuItemToDelete] = useState<MenuItemType | null>(null);
  const [isDeleteMenuItemDialogOpen, setIsDeleteMenuItemDialogOpen] = useState(false);
  const [isGeneratingMenu, setIsGeneratingMenu] = useState(false);
  
  const [isSubmittingTable, setIsSubmittingTable] = useState(false);
  const [isAddTableDialogOpen, setIsAddTableDialogOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<TableType | null>(null);
  const [isEditTableDialogOpen, setIsEditTableDialogOpen] = useState(false);
  const [tableToDelete, setTableToDelete] = useState<TableType | null>(null);
  const [isDeleteTableDialogOpen, setIsDeleteTableDialogOpen] = useState(false);

  const [isBulkAddTableDialogOpen, setIsBulkAddTableDialogOpen] = useState(false);


  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace(`/login?redirect=/restaurant/manage?restaurantId=${restaurantId}`);
      } else if (!isRestaurantOwner) {
        router.replace("/");
      }
    }
  }, [user, isLoggedIn, authLoading, router, restaurantId, isRestaurantOwner]);

  useEffect(() => {
    if (user && isRestaurantOwner && restaurantId) {
      const fetchData = async () => {
        setLoadingData(true);
        try {
          const fetchedRestaurant = await getRestaurantById(restaurantId);
          // Security Check: ensure the logged-in user owns this restaurant
          if (fetchedRestaurant && fetchedRestaurant.ownerId === user.uid) {
            setRestaurant(fetchedRestaurant);
          } else {
            toast({ title: "Access Denied", description: "You do not own this restaurant.", variant: "destructive" });
            router.push("/restaurant/dashboard");
          }
        } catch (error: any) {
          toast({ title: "Failed to load data", description: String(error.message), variant: "destructive" });
        } finally {
          setLoadingData(false);
        }
      };
      fetchData();
    }
  }, [user, isRestaurantOwner, restaurantId, router, toast]);

  const handleRestaurantSubmit = async (data: RestaurantFormValues) => {
    if (!restaurant) return;
    setIsSubmittingRestaurant(true);
    
    // Owners cannot change ownership or verification status.
    const updateData: Partial<Restaurant> = {
        name: data.name,
        cuisine: data.cuisine,
        deliveryTime: data.deliveryTime,
        address: data.address,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail,
        logoUrl: data.logoUrl,
        bannerUrl: data.bannerUrl,
        latitude: data.latitude ? Number(data.latitude) : undefined,
        longitude: data.longitude ? Number(data.longitude) : undefined,
        openingHours: data.openingHours,
        closingHours: data.closingHours,
        isActive: data.isActive,
        fssaiLicense: data.fssaiLicense,
        aiMenuPrompt: data.aiMenuPrompt,
        updatedAt: new Date(),
    };
    
    try {
      await updateRestaurant(restaurantId, updateData);
      toast({
        title: "Restaurant Updated!",
        description: `${data.name} has been successfully updated.`,
        variant: "default",
      });
      setRestaurant(prev => prev ? {...prev, ...updateData} as Restaurant : null);
    } catch (error: any) {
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

    const updatedMenu = (restaurant.menu || []).map(item => 
      item.id === editingMenuItem.id 
        ? { ...item, ...updatedItemData } 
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

    const updatedMenu = (restaurant.menu || []).filter(item => item.id !== menuItemToDelete.id);

    try {
      await updateRestaurant(restaurant.id, { menu: updatedMenu });
      setRestaurant(prev => prev ? {...prev, menu: updatedMenu} : null);
      toast({
        title: "Menu Item Deleted!",
        description: `${menuItemToDelete.name} has been removed from the menu.`,
        variant: "default",
      });
    } catch (error: any) {
      toast({
        title: "Failed to Delete Menu Item",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsDeleteMenuItemDialogOpen(false);
      setMenuItemToDelete(null);
    }
  };

  const handleGenerateMenu = async () => {
    if (!restaurant) return;
    setIsGeneratingMenu(true);
    try {
        const result = await generateMenuForRestaurant({
            restaurantName: restaurant.name,
            cuisine: restaurant.cuisine,
            aiMenuPrompt: restaurant.aiMenuPrompt,
        });

        if (result && result.menuItems.length > 0) {
            const newMenuItems: MenuItemType[] = result.menuItems.map(item => ({
                ...item,
                id: `menu-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
                restaurantId: restaurant.id,
            }));

            await updateRestaurant(restaurant.id, { menu: newMenuItems });
            setRestaurant(prev => prev ? { ...prev, menu: newMenuItems } : null);
            toast({
                title: "Menu Generated!",
                description: `${newMenuItems.length} items have been added to the menu.`,
                variant: "default",
            });
        } else {
            throw new Error("The AI was unable to generate a menu. Please try again.");
        }
    } catch (error: any) {
        toast({
            title: "Failed to Generate Menu",
            description: error.message || "An unexpected error occurred.",
            variant: "destructive",
        });
    } finally {
        setIsGeneratingMenu(false);
    }
  };
  
  const handleAddNewTable = async (tableData: TableFormValues) => {
    if (!restaurant) return;
    setIsSubmittingTable(true);
    const newTable: TableType = {
      ...tableData,
      id: `table-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    };
    const updatedTables = [...(restaurant.tables || []), newTable];
    try {
      await updateRestaurant(restaurant.id, { tables: updatedTables });
      setRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
      toast({ title: "Table Added!", description: `${newTable.name} has been added.`, variant: "default" });
      setIsAddTableDialogOpen(false);
    } catch (error: any) {
      toast({ title: "Failed to Add Table", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingTable(false);
    }
  };

  const handleBulkAddTables = async (values: BulkTableFormValues) => {
    if (!restaurant) return;
    setIsSubmittingTable(true);
    
    const newTables: TableType[] = [];
    for (let i = values.startNumber; i <= values.endNumber; i++) {
        newTables.push({
            id: `table-${Date.now()}-${i}`,
            name: `${values.namePrefix} ${i}`,
            capacity: values.capacity,
        });
    }
    
    const updatedTables = [...(restaurant.tables || []), ...newTables];
    try {
      await updateRestaurant(restaurant.id, { tables: updatedTables });
      setRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
      toast({ title: "Tables Added!", description: `${newTables.length} new tables have been added.`, variant: "default" });
      setIsBulkAddTableDialogOpen(false);
    } catch (error: any) {
      toast({ title: "Failed to Add Tables", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingTable(false);
    }
  };

  const handleOpenEditTableDialog = (table: TableType) => {
    setEditingTable(table);
    setIsEditTableDialogOpen(true);
  };

  const handleUpdateTable = async (updatedTableData: TableFormValues) => {
    if (!restaurant || !editingTable) return;
    setIsSubmittingTable(true);
    const updatedTables = (restaurant.tables || []).map(table =>
      table.id === editingTable.id ? { ...table, ...updatedTableData } : table
    );
    try {
      await updateRestaurant(restaurant.id, { tables: updatedTables });
      setRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
      toast({ title: "Table Updated!", description: `${updatedTableData.name} has been updated.`, variant: "default" });
      setIsEditTableDialogOpen(false);
      setEditingTable(null);
    } catch (error: any) {
      toast({ title: "Failed to Update Table", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingTable(false);
    }
  };

  const handleOpenDeleteTableDialog = (table: TableType) => {
    setTableToDelete(table);
    setIsDeleteTableDialogOpen(true);
  };
  
  const handleTableCapacityChange = async (tableId: string, newCapacity: number) => {
    if (!restaurant) return;

    const updatedTables = (restaurant.tables || []).map(table =>
      table.id === tableId ? { ...table, capacity: newCapacity } : table
    );

    try {
      await updateRestaurant(restaurant.id, { tables: updatedTables });
      setRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
      toast({
        title: "Capacity Updated!",
        description: `Table capacity has been changed to ${newCapacity}.`,
        variant: "default",
      });
    } catch (error: any) {
      toast({
        title: "Failed to Update Capacity",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    }
  };


  const confirmDeleteTable = async () => {
    if (!restaurant || !tableToDelete) return;
    const updatedTables = (restaurant.tables || []).filter(table => table.id !== tableToDelete.id);
    try {
      await updateRestaurant(restaurant.id, { tables: updatedTables });
      setRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
      toast({ title: "Table Deleted!", description: `${tableToDelete.name} has been removed.`, variant: "default" });
    } catch (error: any) {
      toast({ title: "Failed to Delete Table", description: error.message, variant: "destructive" });
    } finally {
      setIsDeleteTableDialogOpen(false);
      setTableToDelete(null);
    }
  };


  if (authLoading || loadingData) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Restaurant Data...</p>
      </div>
    );
  }

  if (!isLoggedIn || !isRestaurantOwner) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
      </div>
    );
  }
  
  if (!restaurant && !loadingData) {
     return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <Utensils className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-3xl font-bold font-headline">Restaurant Not Found</h1>
        <Button onClick={() => router.push('/restaurant/dashboard')} className="mt-6" variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <Button variant="outline" onClick={() => router.push('/restaurant/dashboard')} className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
      </Button>
      
      <Card className="max-w-4xl mx-auto shadow-xl mb-8">
        <CardHeader>
          <CardTitle className="text-2xl font-headline flex items-center gap-2">
            <Store className="h-7 w-7 text-primary" /> Edit Restaurant Details
          </CardTitle>
          <CardDescription>Modify the details for {restaurant?.name}. Menu and tables are managed below.</CardDescription>
        </CardHeader>
        <CardContent>
          {restaurant && (
            <RestaurantForm 
              onSubmit={handleRestaurantSubmit} 
              isSubmitting={isSubmittingRestaurant} 
              defaultValues={restaurant}
              owners={[]} // Not needed for owner view
              supportManagers={[]} // Not needed for owner view
            />
          )}
        </CardContent>
      </Card>

      <Separator className="my-10" />

      <Card className="max-w-4xl mx-auto shadow-xl mb-8">
        <CardHeader className="flex flex-row justify-between items-center">
            <div>
                <CardTitle className="text-2xl font-headline flex items-center gap-2">
                    <ShoppingBag className="h-7 w-7 text-primary" /> Manage Menu Items
                </CardTitle>
                <CardDescription>Add, edit, or remove menu items for {restaurant?.name}.</CardDescription>
            </div>
             <div className="flex items-center gap-2">
                {(!restaurant?.menu || restaurant.menu.length === 0) && (
                    <Button variant="outline" size="sm" onClick={handleGenerateMenu} disabled={isGeneratingMenu}>
                        {isGeneratingMenu ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Wand2 className="mr-2 h-4 w-4" />
                        )}
                        Generate with AI
                    </Button>
                )}
                <Dialog open={isAddMenuItemDialogOpen} onOpenChange={setIsAddMenuItemDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="default" size="sm">
                        <PlusCircle className="mr-2 h-4 w-4" /> Add New Menu Item
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[525px]">
                    <DialogHeader>
                      <DialogTitle className="font-headline text-xl">Add New Menu Item</DialogTitle>
                    </DialogHeader>
                    <MenuItemForm 
                      onSubmit={handleAddNewMenuItem} 
                      isSubmitting={isSubmittingMenuItem}
                      onClose={() => setIsAddMenuItemDialogOpen(false)}
                      mode="add"
                    />
                  </DialogContent>
                </Dialog>
            </div>
        </CardHeader>
        <CardContent>
          {(restaurant?.menu && restaurant.menu.length > 0) ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[70px]">Image</TableHead>
                    <TableHead>Name & Category</TableHead>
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
                      <TableCell>
                        <div className="font-medium">{item.name}</div>
                        <Badge variant="secondary" className="mt-1">{item.category}</Badge>
                      </TableCell>
                      <TableCell>${item.price.toFixed(2)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground truncate max-w-xs">{item.description}</TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button variant="outline" size="sm" onClick={() => handleOpenEditMenuItemDialog(item)}>
                            <Edit2 className="h-3 w-3 mr-1 md:mr-1.5" /> <span className="hidden md:inline">Edit</span>
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleOpenDeleteMenuItemDialog(item)}>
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
            </div>
          )}
        </CardContent>
      </Card>
      
      <Separator className="my-10" />

      <Card className="max-w-4xl mx-auto shadow-xl">
        <CardHeader className="flex flex-row justify-between items-center">
            <div>
                <CardTitle className="text-2xl font-headline flex items-center gap-2">
                    <Armchair className="h-7 w-7 text-primary" /> Manage Tables
                </CardTitle>
                <CardDescription>Define the seating arrangement for table bookings.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                <Dialog open={isBulkAddTableDialogOpen} onOpenChange={setIsBulkAddTableDialogOpen}>
                  <DialogTrigger asChild>
                     <Button variant="outline" size="sm">
                        <Layers className="mr-2 h-4 w-4" /> Bulk Add Tables
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle className="font-headline text-xl">Bulk Add Tables</DialogTitle>
                    </DialogHeader>
                    <BulkTableForm 
                      onSubmit={handleBulkAddTables} 
                      isSubmitting={isSubmittingTable}
                      onClose={() => setIsBulkAddTableDialogOpen(false)}
                    />
                  </DialogContent>
                </Dialog>
                <Dialog open={isAddTableDialogOpen} onOpenChange={setIsAddTableDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="default" size="sm">
                        <PlusCircle className="mr-2 h-4 w-4" /> Add Single Table
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle className="font-headline text-xl">Add New Table</DialogTitle>
                    </DialogHeader>
                    <TableForm 
                      onSubmit={handleAddNewTable} 
                      isSubmitting={isSubmittingTable}
                      onClose={() => setIsAddTableDialogOpen(false)}
                      mode="add"
                    />
                  </DialogContent>
                </Dialog>
            </div>
        </CardHeader>
        <CardContent>
          {(restaurant?.tables && restaurant.tables.length > 0) ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Table Name / Number</TableHead>
                    <TableHead className="w-1/3">Capacity (Seats)</TableHead>
                    <TableHead className="text-right w-[180px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {restaurant.tables.sort((a,b) => a.name.localeCompare(b.name, undefined, {numeric: true})).map((table: TableType) => (
                    <TableRow key={table.id}>
                      <TableCell className="font-medium">{table.name}</TableCell>
                       <TableCell>
                        <Select
                          value={String(table.capacity)}
                          onValueChange={(value) => handleTableCapacityChange(table.id, Number(value))}
                        >
                          <SelectTrigger className="w-[120px]">
                            <SelectValue placeholder="Capacity" />
                          </SelectTrigger>
                          <SelectContent>
                            {[...Array(12)].map((_, i) => (
                              <SelectItem key={i + 1} value={String(i + 1)}>
                                {i + 1} Seat{i > 0 ? 's' : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button variant="outline" size="sm" onClick={() => handleOpenEditTableDialog(table)}>
                            <Edit2 className="h-3 w-3 mr-1 md:mr-1.5" /> <span className="hidden md:inline">Edit</span>
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleOpenDeleteTableDialog(table)}>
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
              <Armchair className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No tables have been configured for this restaurant yet.</p>
            </div>
          )}
        </CardContent>
      </Card>


      <Dialog open={isEditMenuItemDialogOpen} onOpenChange={(open) => { setIsEditMenuItemDialogOpen(open); if (!open) setEditingMenuItem(null); }}>
        <DialogContent className="sm:max-w-[525px]">
          <DialogHeader>
            <DialogTitle className="font-headline text-xl">Edit Menu Item</DialogTitle>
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

      <AlertDialog open={isDeleteMenuItemDialogOpen} onOpenChange={setIsDeleteMenuItemDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the menu item "{menuItemToDelete?.name}".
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
      
      <Dialog open={isEditTableDialogOpen} onOpenChange={(open) => { setIsEditTableDialogOpen(open); if (!open) setEditingTable(null); }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="font-headline text-xl">Edit Table</DialogTitle>
          </DialogHeader>
          {editingTable && (
            <TableForm
              onSubmit={handleUpdateTable}
              isSubmitting={isSubmittingTable}
              defaultValues={editingTable}
              onClose={() => { setIsEditTableDialogOpen(false); setEditingTable(null); }}
              mode="edit"
            />
          )}
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={isDeleteTableDialogOpen} onOpenChange={setIsDeleteTableDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the table "{tableToDelete?.name}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setTableToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteTable}>
              Yes, delete table
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>


    </div>
  );
}

    