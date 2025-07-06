
"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { agentAcceptOrder, agentRejectOrder, agentUpdateOrderStatus } from "@/data/db";
import type { Order, OrderStatus } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShieldAlert, Bike, PackageSearch, User, MapPin, Check, X, Briefcase, History, DollarSign, ListChecks, Landmark, Store } from "lucide-react";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { collection, onSnapshot, query, where, Timestamp } from "firebase/firestore";
import { firestore } from "@/lib/firebase-config";

export default function AgentDashboardPage() {
  const { user, isLoggedIn, loading: authLoading, isAgent } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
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
      setLoadingOrders(true);
      const ordersCol = collection(firestore, "orders");
      const q = query(ordersCol, where("agentId", "==", user.uid));

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const fetchedOrders = snapshot.docs.map((doc) => {
            const data = doc.data();
            const orderDate = data.orderDate instanceof Timestamp ? data.orderDate.toDate() : new Date(data.orderDate);
            const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : (data.updatedAt ? new Date(data.updatedAt) : undefined);
            
            return {
              ...data,
              id: doc.id,
              orderDate,
              updatedAt,
            } as Order;
          }).sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());

          setOrders(fetchedOrders);
          setLoadingOrders(false);
        },
        (error) => {
          console.error("Error fetching real-time agent orders:", error);
          toast({ title: "Failed to load orders", description: String(error), variant: "destructive" });
          setLoadingOrders(false);
        }
      );

      // Cleanup subscription on unmount
      return () => unsubscribe();
    }
  }, [user, isAgent, toast]);

  const { requests, activeDeliveries } = useMemo(() => {
    const requests = orders.filter(o => o.status === 'pending_agent_acceptance');
    const activeDeliveries = orders.filter(o => 
      o.status !== 'pending_agent_acceptance' && 
      o.status !== 'delivered' && 
      o.status !== 'cancelled'
    );
    return { requests, activeDeliveries };
  }, [orders]);

  const handleAcceptOrder = async (orderId: string) => {
    if (!user) return;
    try {
      await agentAcceptOrder(orderId, user.uid);
      toast({ title: "Order Accepted!", description: "The delivery has been added to your active deliveries.", variant: "default" });
    } catch (error) {
      toast({ title: "Failed to accept order", description: String(error), variant: "destructive" });
    }
  };

  const handleRejectOrder = async (orderId: string) => {
    if (!user) return;
    try {
      await agentRejectOrder(orderId, user.uid);
      toast({ title: "Order Rejected", description: "The order has been returned to the assignment pool.", variant: "default" });
    } catch (error) {
      toast({ title: "Failed to reject order", description: String(error), variant: "destructive" });
    }
  };

  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    if (!user) return;
    try {
      await agentUpdateOrderStatus(orderId, user.uid, newStatus);
      toast({
        title: "Order Status Updated",
        description: `Order status changed to ${newStatus.replace(/_/g, " ")}.`,
        variant: "default",
      });
    } catch (error) {
      console.error("Failed to update order status:", error);
      toast({ title: "Status Update Failed", description: String(error), variant: "destructive" });
    }
  };

  if (authLoading || (isLoggedIn && !isAgent && loadingOrders)) {
    return (
      <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Agent Dashboard...</p>
      </div>
    );
  }

  if (!isLoggedIn || !isAgent || !user) {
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
          <Bike className="h-10 w-10" /> Your Delivery Hub
        </h1>
        <p className="text-lg text-muted-foreground mt-2">
          Hello, {user?.fullName || user?.email}! Here are your assignments and earnings.
        </p>
      </header>

      {/* Earnings Summary Section */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold font-headline mb-4">Earnings Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Deliveries Completed</CardTitle>
              <ListChecks className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{user.deliveriesCompleted ?? 0}</div>
              <p className="text-xs text-muted-foreground">All-time completed deliveries</p>
            </CardContent>
          </Card>
          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Payout</CardTitle>
              <Landmark className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${(user.pendingPayout ?? 0).toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">Earnings since last payout</p>
            </CardContent>
          </Card>
          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${(user.totalEarnings ?? 0).toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">All-time gross earnings</p>
            </CardContent>
          </Card>
        </div>
      </section>

      {loadingOrders ? (
        <div className="flex justify-center items-center py-10">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-12">
          {/* New Delivery Requests Section */}
          <section>
            <h2 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2">
              <PackageSearch className="h-7 w-7 text-accent" /> New Delivery Requests ({requests.length})
            </h2>
            {requests.length === 0 ? (
              <p className="text-muted-foreground pl-2">No new requests. Check back soon!</p>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {requests.map(order => (
                  <Card key={order.id} className="shadow-lg hover:shadow-xl transition-shadow flex flex-col bg-accent/10 border-accent">
                    <CardHeader>
                      <CardTitle className="text-lg font-headline">Order #{order.id}</CardTitle>
                      <CardDescription>
                        From: <span className="font-semibold text-primary">{order.restaurantName}</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-grow space-y-3">
                       <div className="flex items-start gap-2 text-sm">
                          <Store className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                          <div>
                              <p className="text-xs text-muted-foreground">Pickup From</p>
                              <p className="font-semibold">{order.restaurantAddress || 'N/A'}</p>
                          </div>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <MapPin className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                        <div>
                            <p className="text-xs text-muted-foreground">Deliver To</p>
                            <p className="font-semibold">{order.deliveryAddress}</p>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground pt-2">
                        Placed: {format(new Date(order.orderDate), "MMM d, h:mm a")}
                      </p>
                       <p className="font-semibold">Total: ${order.totalAmount.toFixed(2)}</p>
                    </CardContent>
                    <CardFooter className="flex justify-between gap-2">
                      <Button onClick={() => handleAcceptOrder(order.id)} className="w-full">
                        <Check className="mr-2 h-4 w-4" /> Accept
                      </Button>
                      <Button onClick={() => handleRejectOrder(order.id)} variant="destructive" className="w-full">
                        <X className="mr-2 h-4 w-4" /> Reject
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <Separator />

          {/* Active Deliveries Section */}
          <section>
            <h2 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2">
               <Briefcase className="h-7 w-7 text-primary" /> My Active Deliveries ({activeDeliveries.length})
            </h2>
             {activeDeliveries.length === 0 ? (
              <p className="text-muted-foreground pl-2">You have no active deliveries.</p>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeDeliveries.map((order) => (
                  <Card key={order.id} className="shadow-lg hover:shadow-xl transition-shadow flex flex-col">
                    <CardHeader className="flex flex-row justify-between items-start">
                      <div>
                        <CardTitle className="text-lg font-headline">Order #{order.id}</CardTitle>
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
                          <Store className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                          <div>
                              <p className="text-xs text-muted-foreground">Pickup From</p>
                              <p className="font-semibold text-sm">{order.restaurantAddress || 'N/A'}</p>
                          </div>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                          <MapPin className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                          <div>
                              <p className="text-xs text-muted-foreground">Deliver To</p>
                              <p className="font-semibold text-sm">{order.deliveryAddress}</p>
                          </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm pt-2">
                          <User className="h-4 w-4 text-muted-foreground shrink-0"/>
                          <p>Customer ID: {order.userId.substring(0, 10)}...</p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                          Accepted: {format(new Date(order.updatedAt || order.orderDate), "MMM d, h:mm a")}
                      </p>
                    </CardContent>
                    <CardFooter className="flex justify-between">
                       <Button asChild variant="outline">
                        <Link href={`/orders/${order.id}`}><History className="mr-2 h-4 w-4"/>Details</Link>
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button>Update Status</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                           <DropdownMenuItem 
                              disabled={order.status === 'out_for_delivery' || order.status === 'delivered'}
                              onClick={() => handleStatusUpdate(order.id, 'out_for_delivery')}>
                                Out for Delivery
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              disabled={order.status === 'delivered'}
                              onClick={() => handleStatusUpdate(order.id, 'delivered')}>
                                Delivered
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
