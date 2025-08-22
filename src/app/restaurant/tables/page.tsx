
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter, useSearchParams } from "next/navigation";
import { getRestaurantById, updateRestaurant, getRestaurantsByOwnerId } from "@/data/db";
import type { Restaurant, Table as TableType, TableShape } from "@/types";
import { TableForm, type TableFormValues } from "@/components/admin/table-form";
import { BulkTableForm, type BulkTableFormValues } from "@/components/restaurants/bulk-table-form";
import { Loader2, ShieldAlert, Store, Utensils, PlusCircle, Edit2, Trash2, Armchair, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VisualTableLayout } from "@/components/restaurants/visual-table-layout";
import { collection, onSnapshot, query, where, Timestamp } from "firebase/firestore";
import { firestore } from "@/lib/firebase-config";
import type { Order } from "@/types";
import { tableShapes } from "@/types";

export default function ManageTablesPage() {
  const { user, isLoggedIn, loading: authLoading, isRestaurantOwner } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [allRestaurants, setAllRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  
  const [isSubmittingTable, setIsSubmittingTable] = useState(false);
  const [isAddTableDialogOpen, setIsAddTableDialogOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<TableType | null>(null);
  const [isEditTableDialogOpen, setIsEditTableDialogOpen] = useState(false);
  const [tableToDelete, setTableToDelete] = useState<TableType | null>(null);
  const [isDeleteTableDialogOpen, setIsDeleteTableDialogOpen] = useState(false);
  const [isBulkAddTableDialogOpen, setIsBulkAddTableDialogOpen] = useState(false);

  // Fetch all restaurants for the owner
  useEffect(() => {
    if (user && isRestaurantOwner) {
      const fetchRestaurants = async () => {
        setLoadingData(true);
        try {
          const ownedRestaurants = await getRestaurantsByOwnerId(user.uid);
          if (ownedRestaurants.length > 0) {
            setAllRestaurants(ownedRestaurants);
            const restaurantIdFromUrl = searchParams.get('restaurantId');
            const targetRestaurant = ownedRestaurants.find(r => r.id === restaurantIdFromUrl) || ownedRestaurants[0];
            setSelectedRestaurant(targetRestaurant);
          } else {
            setSelectedRestaurant(null);
            setAllRestaurants([]);
          }
        } catch (error) {
          toast({ title: "Error loading restaurants", description: String(error), variant: "destructive" });
        } finally {
          setLoadingData(false);
        }
      };
      fetchRestaurants();
    }
  }, [user, isRestaurantOwner, toast, searchParams]);

  // Listen for orders for the selected restaurant
  useEffect(() => {
    if (!selectedRestaurant) {
      setOrders([]);
      return;
    }
    const q = query(collection(firestore, 'orders'), where('restaurantId', '==', selectedRestaurant.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedOrders = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          orderDate: (data.orderDate as Timestamp).toDate(),
        } as Order;
      });
      setOrders(fetchedOrders);
    });
    return () => unsubscribe();
  }, [selectedRestaurant]);

  const handleRestaurantChange = (restaurantId: string) => {
    const newSelected = allRestaurants.find(r => r.id === restaurantId);
    if (newSelected) {
      setSelectedRestaurant(newSelected);
      router.push(`/restaurant/tables?restaurantId=${restaurantId}`, { scroll: false });
    }
  };

  const handleAddNewTable = async (tableData: TableFormValues) => {
    if (!selectedRestaurant) return;
    setIsSubmittingTable(true);
    const newTable: TableType = {
      ...tableData,
      id: `table-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    };
    const updatedTables = [...(selectedRestaurant.tables || []), newTable];
    try {
      await updateRestaurant(selectedRestaurant.id, { tables: updatedTables });
      setSelectedRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
      toast({ title: "Table Added!", description: `${newTable.name} has been added.`, variant: "default" });
      setIsAddTableDialogOpen(false);
    } catch (error: any) {
      toast({ title: "Failed to Add Table", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingTable(false);
    }
  };

  const handleBulkAddTables = async (values: BulkTableFormValues) => {
    if (!selectedRestaurant) return;
    setIsSubmittingTable(true);
    const newTables: TableType[] = [];
    for (let i = values.startNumber; i <= values.endNumber; i++) {
        newTables.push({
            id: `table-${Date.now()}-${i}`,
            name: `${values.namePrefix} ${i}`,
            capacity: values.capacity,
            shape: values.shape,
        });
    }
    const updatedTables = [...(selectedRestaurant.tables || []), ...newTables];
    try {
      await updateRestaurant(selectedRestaurant.id, { tables: updatedTables });
      setSelectedRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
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
    if (!selectedRestaurant || !editingTable) return;
    setIsSubmittingTable(true);
    const updatedTables = (selectedRestaurant.tables || []).map(table =>
      table.id === editingTable.id ? { ...table, ...updatedTableData } : table
    );
    try {
      await updateRestaurant(selectedRestaurant.id, { tables: updatedTables });
      setSelectedRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
      toast({ title: "Table Updated!", description: `${updatedTableData.name} has been updated.`, variant: "default" });
      setIsEditTableDialogOpen(false);
      setEditingTable(null);
    } catch (error: any) {
      toast({ title: "Failed to Update Table", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingTable(false);
    }
  };
  
  const handleTableUpdate = async (tableId: string, field: 'capacity' | 'shape', value: number | string) => {
    if (!selectedRestaurant) return;
    const updatedTables = (selectedRestaurant.tables || []).map(table =>
      table.id === tableId ? { ...table, [field]: value } : table
    );
    try {
      await updateRestaurant(selectedRestaurant.id, { tables: updatedTables });
      setSelectedRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
      toast({
        title: `Table ${field} Updated!`,
        variant: "default",
      });
    } catch (error: any) {
      toast({
        title: `Failed to Update ${field}`,
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    }
  };


  const handleOpenDeleteTableDialog = (table: TableType) => {
    setTableToDelete(table);
    setIsDeleteTableDialogOpen(true);
  };

  const confirmDeleteTable = async () => {
    if (!selectedRestaurant || !tableToDelete) return;
    const updatedTables = (selectedRestaurant.tables || []).filter(table => table.id !== tableToDelete.id);
    try {
      await updateRestaurant(selectedRestaurant.id, { tables: updatedTables });
      setSelectedRestaurant(prev => prev ? { ...prev, tables: updatedTables } : null);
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
        <p className="text-muted-foreground">Loading Table Management...</p>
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

  if (!selectedRestaurant && !loadingData) {
     return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <Utensils className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-3xl font-bold font-headline">No Restaurant Found</h1>
        <p className="text-muted-foreground mt-2">Please select a restaurant to manage its tables.</p>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <header className="mb-8 flex flex-col md:flex-row justify-between items-start gap-4">
          <div>
            <h1 className="text-4xl font-bold font-headline text-primary flex items-center gap-3">
              <Armchair className="h-10 w-10" /> Table Management
            </h1>
            <p className="text-lg text-muted-foreground mt-2">
              View, add, and edit tables for your restaurant.
            </p>
          </div>
          {allRestaurants.length > 1 && (
              <div className="w-full md:w-auto md:min-w-[250px]">
                <Select value={selectedRestaurant?.id} onValueChange={handleRestaurantChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Switch Restaurant..." />
                  </SelectTrigger>
                  <SelectContent>
                    {allRestaurants.map(r => (
                      <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
      </header>

      <Card className="mb-8 shadow-lg">
        <CardHeader>
            <CardTitle>Live Table View</CardTitle>
            <CardDescription>Visual layout of your tables and their current status based on dine-in orders.</CardDescription>
        </CardHeader>
        <CardContent>
            <VisualTableLayout tables={selectedRestaurant.tables || []} orders={orders} />
        </CardContent>
      </Card>
      
      <Card className="shadow-lg">
        <CardHeader className="flex flex-row justify-between items-center">
            <div>
                <CardTitle className="text-2xl font-headline flex items-center gap-2">
                    <Store className="h-7 w-7 text-primary" /> Table Configuration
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
          {(selectedRestaurant?.tables && selectedRestaurant.tables.length > 0) ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name / Number</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead>Shape</TableHead>
                    <TableHead className="text-right w-[180px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedRestaurant.tables.sort((a,b) => a.name.localeCompare(b.name, undefined, {numeric: true})).map((table: TableType) => (
                    <TableRow key={table.id}>
                      <TableCell className="font-medium">{table.name}</TableCell>
                       <TableCell>
                        <Select
                          value={String(table.capacity)}
                          onValueChange={(value) => handleTableUpdate(table.id, 'capacity', Number(value))}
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
                       <TableCell>
                         <Select
                          value={table.shape}
                          onValueChange={(value: TableShape) => handleTableUpdate(table.id, 'shape', value)}
                        >
                          <SelectTrigger className="w-[120px]">
                            <SelectValue placeholder="Shape" />
                          </SelectTrigger>
                          <SelectContent>
                            {tableShapes.map((shape) => (
                              <SelectItem key={shape} value={shape} className="capitalize">
                                {shape}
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
