"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { getOrdersByUserId } from "@/data/db"; // Updated import
import type { Order } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, History, ShoppingBasket, PackageSearch } from "lucide-react";
import { format } from "date-fns";

export default function MyOrdersPage() {
  const { user, isLoggedIn, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      router.push("/login?redirect=/my-orders");
    }
  }, [authLoading, isLoggedIn, router]);

  useEffect(() => {
    if (user && isLoggedIn) {
      const fetchOrders = async () => {
        setLoadingOrders(true);
        try {
          const userOrders = await getOrdersByUserId(user.uid);
          setOrders(userOrders.sort((a,b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()));
        } catch (error) {
          console.error("Failed to fetch orders:", error);
          // Handle error (e.g., show a toast)
        } finally {
          setLoadingOrders(false);
        }
      };
      fetchOrders();
    }
  }, [user, isLoggedIn]);

  if (authLoading || loadingOrders) {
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

      {orders.length === 0 ? (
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
                  <CardTitle className="text-xl font-headline">Order #{order.id.substring(0,8)}</CardTitle>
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
