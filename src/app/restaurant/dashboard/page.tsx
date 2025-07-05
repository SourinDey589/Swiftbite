
"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { firestore, Timestamp } from "@/lib/firebase-config";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import type { Order, Restaurant, OrderStatus } from "@/types";
import { getRestaurantByOwnerId, restaurantUpdateOrderStatus } from "@/data/db";
import { useToast } from "@/hooks/use-toast";
import { ChefHat, Loader2, ShieldAlert, ListOrdered, CheckCircle, XCircle, CookingPot, Bike } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";

const getBadgeVariant = (status: OrderStatus) => {
  switch (status) {
    case 'cancelled':
      return 'destructive';
    case 'delivered':
      return 'default';
    case 'ready_for_pickup':
        return 'default';
    case 'confirmed':
    case 'preparing':
      return 'secondary';
    default:
      return 'outline';
  }
};


export default function RestaurantDashboardPage() {
  const { user, isLoggedIn, loading: authLoading, isRestaurantOwner } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Auth and restaurant data fetching
  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/restaurant/dashboard");
      } else if (!isRestaurantOwner) {
        router.replace("/");
      } else if (user) {
        const fetchData = async () => {
          setLoadingData(true);
          try {
            const ownedRestaurant = await getRestaurantByOwnerId(user.uid);
            if (ownedRestaurant) {
              setRestaurant(ownedRestaurant);
            } else {
              toast({ title: "No Restaurant Found", description: "Your user account is not associated with a restaurant.", variant: "destructive" });
            }
          } catch (error) {
            toast({ title: "Error loading restaurant data", description: String(error), variant: "destructive" });
          } finally {
            setLoadingData(false);
          }
        };
        fetchData();
      }
    }
  }, [authLoading, isLoggedIn, isRestaurantOwner, user, router, toast]);

  // Real-time order fetching
  useEffect(() => {
    if (!restaurant) return;
    setLoadingData(true);
    const ordersCol = collection(firestore, "orders");
    // Removed orderBy from the query to avoid needing a composite index.
    // Sorting will be done on the client.
    const q = query(
      ordersCol,
      where("restaurantId", "==", restaurant.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedOrders = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          orderDate: (data.orderDate as Timestamp).toDate(),
          updatedAt: data.updatedAt ? (data.updatedAt as Timestamp).toDate() : undefined,
        } as Order;
      });
      // Sort orders by date descending on the client
      const sortedOrders = fetchedOrders.sort((a, b) => b.orderDate.getTime() - a.orderDate.getTime());
      setOrders(sortedOrders);
       setLoadingData(false);
    }, (error) => {
      console.error("Error fetching real-time orders:", error);
      toast({ title: "Failed to load orders", description: String(error), variant: "destructive" });
       setLoadingData(false);
    });

    return () => unsubscribe();
  }, [restaurant, toast]);
  
  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    if (!restaurant) return;
    try {
        await restaurantUpdateOrderStatus(orderId, restaurant.id, newStatus);
        toast({
            title: "Order Updated",
            description: `Order status changed to ${newStatus.replace(/_/g, " ")}.`,
            variant: "default",
        });
    } catch (error) {
        toast({ title: "Update Failed", description: String(error), variant: "destructive" });
    }
  };

  const { newOrders, preparingOrders, readyOrders } = useMemo(() => ({
    newOrders: orders.filter(o => o.status === 'pending'),
    preparingOrders: orders.filter(o => o.status === 'confirmed' || o.status === 'preparing'),
    readyOrders: orders.filter(o => o.status === 'ready_for_pickup'),
  }), [orders]);


  if (authLoading || (isLoggedIn && !restaurant && loadingData)) {
    return (
      <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Restaurant Dashboard...</p>
      </div>
    );
  }

  if (!isLoggedIn || !isRestaurantOwner) {
     return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
        <p className="text-muted-foreground mt-2">You must be a restaurant owner to view this page.</p>
        <Button onClick={() => router.push('/')} className="mt-6">Go to Homepage</Button>
      </div>
    );
  }
  
  if (!restaurant && !loadingData) {
     return (
       <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] text-center">
        <ChefHat className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-3xl font-bold font-headline">No Restaurant Found</h1>
        <p className="text-muted-foreground mt-2">Your account is not linked to a restaurant. Please contact an admin.</p>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <header className="mb-8">
        <h1 className="text-4xl font-bold font-headline text-primary flex items-center gap-3">
          <ChefHat className="h-10 w-10" /> {restaurant?.name} Dashboard
        </h1>
        <p className="text-lg text-muted-foreground mt-2">
          Manage your incoming orders and kitchen workflow.
        </p>
      </header>
      
      {loadingData && orders.length === 0 ? (
         <div className="flex justify-center items-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-12">
            {/* New Orders Section */}
            <section>
                <h2 className="text-2xl font-bold font-headline mb-4">New Orders ({newOrders.length})</h2>
                {newOrders.length === 0 ? <p className="text-muted-foreground">No new orders at the moment.</p> : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {newOrders.map(order => (
                            <Card key={order.id} className="shadow-lg">
                                <CardHeader>
                                    <CardTitle>Order #{order.id}</CardTitle>
                                    <CardDescription>{format(new Date(order.orderDate), "PPp")}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <ul>
                                        {order.items.map(item => <li key={item.menuItemId}>{item.quantity} x {item.name}</li>)}
                                    </ul>
                                </CardContent>
                                <CardFooter className="flex gap-2">
                                    <Button className="w-full" onClick={() => handleStatusUpdate(order.id, 'confirmed')}><CheckCircle className="mr-2 h-4 w-4"/>Confirm</Button>
                                    <Button className="w-full" variant="destructive" onClick={() => handleStatusUpdate(order.id, 'cancelled')}><XCircle className="mr-2 h-4 w-4"/>Reject</Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                )}
            </section>
            
            <Separator />

            {/* All Orders Table */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl font-headline flex items-center gap-2">
                        <ListOrdered className="h-7 w-7"/> All Orders
                    </CardTitle>
                    <CardDescription>Full history of your restaurant's orders.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Order ID</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Items</TableHead>
                                <TableHead>Total</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {orders.map(order => (
                                <TableRow key={order.id}>
                                    <TableCell className="font-mono text-xs">{order.id}</TableCell>
                                    <TableCell>{format(new Date(order.orderDate), "PPp")}</TableCell>
                                    <TableCell>
                                        <Badge variant={getBadgeVariant(order.status)} className="capitalize">{order.status.replace(/_/g, ' ')}</Badge>
                                    </TableCell>
                                    <TableCell>{order.items.reduce((acc, item) => acc + item.quantity, 0)}</TableCell>
                                    <TableCell>${order.totalAmount.toFixed(2)}</TableCell>
                                    <TableCell className="text-right space-x-2">
                                        {order.status === 'confirmed' && (
                                            <Button size="sm" onClick={() => handleStatusUpdate(order.id, 'preparing')}><CookingPot className="h-4 w-4"/> Start Preparing</Button>
                                        )}
                                        {order.status === 'preparing' && (
                                            <Button size="sm" onClick={() => handleStatusUpdate(order.id, 'ready_for_pickup')}><Bike className="h-4 w-4"/> Ready for Pickup</Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}
