
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { Timestamp, collection, query, where, onSnapshot } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import type { Order } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, History, PackageSearch } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function MyOrdersPage() {
  const { user, isLoggedIn, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore(); // Correctly get firestore instance
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      router.push("/login?redirect=/my-orders");
    }
  }, [authLoading, isLoggedIn, router]);

  useEffect(() => {
    if (user && isLoggedIn && firestore) { // Ensure firestore is available
      setLoadingOrders(true);
      const ordersCol = collection(firestore, "orders");
      // The orderBy clause was removed from the query to prevent a composite index requirement.
      // Sorting will now be handled on the client-side after data is fetched.
      const q = query(
        ordersCol, 
        where("userId", "==", user.uid)
      );

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const fetchedOrders = snapshot.docs.map((doc) => {
            const data = doc.data();
            // Ensure Timestamps are converted to Dates
            const orderDate = data.orderDate instanceof Timestamp ? data.orderDate.toDate() : new Date(data.orderDate);
            const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : (data.updatedAt ? new Date(data.updatedAt) : undefined);

            return {
              ...data,
              id: doc.id,
              orderDate,
              updatedAt,
            } as Order;
          });
          // Sort the orders by date on the client side.
          const sortedOrders = fetchedOrders.sort((a, b) => b.orderDate.getTime() - a.orderDate.getTime());
          setOrders(sortedOrders);
          setLoadingOrders(false);
        },
        (error) => {
          console.error("Failed to fetch real-time orders:", error);
          toast({ title: "Failed to load orders", description: String(error.message), variant: "destructive" });
          setLoadingOrders(false);
        }
      );

      // Cleanup listener on component unmount
      return () => unsubscribe();
    }
  }, [user, isLoggedIn, toast, firestore]);

  if (authLoading || (isLoggedIn && loadingOrders)) {
    return (
      <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading your orders...</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    // This case should ideally be handled by the redirect, but as a fallback:
    return (
       <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
        <p className="text-muted-foreground">Please log in to view your orders.</p>
        <Button asChild className="mt-4"><Link href="/login">Log In</Link></Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary flex items-center justify-center gap-3">
          <History className="h-10 w-10" /> My Order History
        </h1>
        <p className="text-lg text-muted-foreground mt-2">Track your past and current orders with SwiftBites.</p>
      </header>

      {loadingOrders ? (
         <div className="flex justify-center items-center py-10">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
         </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-10">
          <PackageSearch className="mx-auto h-24 w-24 text-muted-foreground mb-6" />
          <h2 className="text-2xl font-semibold mb-2 font-headline">No Orders Yet!</h2>
          <p className="text-muted-foreground mb-6">You haven't placed any orders. Let's find something delicious!</p>
          <Button asChild>
            <Link href="/restaurants">Browse Restaurants</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <Card key={order.id} className="shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader className="flex flex-row justify-between items-start">
                <div>
                  <CardTitle className="text-lg font-headline">Order #{order.id}</CardTitle>
                  <CardDescription>
                    From: {order.restaurantName} | Placed: {format(new Date(order.orderDate), "MMM d, yyyy")}
                  </CardDescription>
                </div>
                <Badge variant={order.status === 'cancelled' ? 'destructive' : order.status === 'delivered' ? 'default' : 'secondary'} className="capitalize">
                  {order.status.replace(/_/g, ' ')}
                </Badge>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground list-disc list-inside mb-2">
                  {order.items.slice(0, 2).map(item => <li key={item.menuItemId}>{item.name} x {item.quantity}</li>)}
                  {order.items.length > 2 && <li>...and {order.items.length - 2} more items</li>}
                </ul>
                <p className="font-semibold">Total: ${order.totalAmount.toFixed(2)}</p>
              </CardContent>
              <CardFooter>
                <Button asChild variant="outline">
                  <Link href={`/orders/${order.id}`}>View Details</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
