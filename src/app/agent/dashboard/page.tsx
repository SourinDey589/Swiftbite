
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { getOrdersByAgentId } from "@/data/db";
import type { Order } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShieldAlert, Bike, PackageSearch, User, MapPin } from "lucide-react";
import { format } from "date-fns";

export default function AgentDashboardPage() {
  const { user, isLoggedIn, loading: authLoading, isAgent } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/agent/dashboard");
      } else if (!isAgent) {
        router.replace("/");
      }
    }
  }, [authLoading, isLoggedIn, isAgent, router]);

  useEffect(() => {
    if (user && isAgent) {
      const fetchAgentOrders = async () => {
        setLoadingOrders(true);
        try {
          // Fetch only active orders for the agent
          const agentOrders = await getOrdersByAgentId(user.uid);
          setOrders(agentOrders);
        } catch (error) {
          console.error("Failed to fetch agent orders:", error);
          // Handle error (e.g., show a toast)
        } finally {
          setLoadingOrders(false);
        }
      };
      fetchAgentOrders();
    }
  }, [user, isAgent]);

  if (authLoading || (isLoggedIn && !isAgent && loadingOrders)) {
    return (
      <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Agent Dashboard...</p>
      </div>
    );
  }

  if (!isLoggedIn || !isAgent) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
        <p className="text-muted-foreground mt-2">You must be a delivery agent to view this page.</p>
        <Button onClick={() => router.push('/')} className="mt-6">Go to Homepage</Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <header className="mb-8">
        <h1 className="text-4xl font-bold font-headline text-primary flex items-center gap-3">
          <Bike className="h-10 w-10" /> Your Delivery Route
        </h1>
        <p className="text-lg text-muted-foreground mt-2">
          Hello, {user?.fullName || user?.email}! Here are your active assignments.
        </p>
      </header>

      {loadingOrders ? (
        <div className="flex justify-center items-center py-10">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-lg shadow-md">
          <PackageSearch className="mx-auto h-24 w-24 text-muted-foreground mb-6" />
          <h2 className="text-2xl font-semibold mb-2 font-headline">No Active Deliveries</h2>
          <p className="text-muted-foreground mb-6">You have no orders assigned to you at the moment. Check back soon!</p>
          {/* We could add a button to change availability status here in the future */}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.map((order) => (
            <Card key={order.id} className="shadow-lg hover:shadow-xl transition-shadow flex flex-col">
              <CardHeader className="flex flex-row justify-between items-start">
                <div>
                  <CardTitle className="text-xl font-headline">Order #{order.id.substring(0,8)}</CardTitle>
                  <CardDescription>
                    From: <span className="font-semibold text-primary">{order.restaurantName}</span>
                  </CardDescription>
                </div>
                <Badge variant={order.status === 'out_for_delivery' ? 'default' : 'secondary'} className="capitalize">
                  {order.status.replace(/_/g, ' ')}
                </Badge>
              </CardHeader>
              <CardContent className="flex-grow space-y-3">
                <div className="flex items-start gap-2 text-sm">
                    <MapPin className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                    <p className="font-semibold">{order.deliveryAddress}</p>
                </div>
                 <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground shrink-0"/>
                    <p>{order.userId.substring(0, 15)}...</p> {/* Customer ID, should be name ideally */}
                </div>
                <p className="text-sm text-muted-foreground">
                    Placed: {format(new Date(order.orderDate), "MMM d, h:mm a")}
                </p>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button asChild variant="default">
                  <Link href={`/orders/${order.id}`}>View Full Details</Link>
                </Button>
                {/* Future actions for agents can go here */}
                {/* <Button variant="outline">Update Status</Button> */}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
