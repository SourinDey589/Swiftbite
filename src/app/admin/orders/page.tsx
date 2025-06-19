
"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { firestore } from "@/lib/firebase-config";
import { collection, onSnapshot, query, orderBy as firestoreOrderBy, Timestamp } from "firebase/firestore"; // Added Timestamp import
import { updateOrderStatus } from "@/data/db"; // Removed getAllOrdersForAdmin as onSnapshot is used
import type { Order, OrderStatus } from "@/types";
import { orderStatusList } from "@/types";
import { Loader2, ShieldAlert, ListOrdered, Search, Eye, Edit3, Filter, XCircle } from "lucide-react";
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
import { format } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

export default function AdminOrdersPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/orders");
      } else if (adminUser && !adminUser.isAdmin) {
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router]);

  useEffect(() => {
    if (adminUser?.isAdmin) {
      setLoadingOrders(true);
      const ordersCol = collection(firestore, "orders");
      const q = query(ordersCol, firestoreOrderBy("orderDate", "desc"));

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const fetchedOrders = snapshot.docs.map((doc) => {
            const data = doc.data();
            // Manually convert Timestamps
            const orderDate = data.orderDate instanceof Timestamp ? data.orderDate.toDate() : new Date(data.orderDate);
            const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : (data.updatedAt ? new Date(data.updatedAt) : undefined);

            return { 
              ...data, 
              id: doc.id,
              orderDate,
              updatedAt,
             } as Order;
          });
          setOrders(fetchedOrders);
          setLoadingOrders(false);
        },
        (error) => {
          console.error("Error fetching real-time orders:", error);
          toast({ title: "Failed to load orders", description: String(error), variant: "destructive" });
          setLoadingOrders(false);
        }
      );
      return () => unsubscribe(); // Cleanup listener on component unmount
    }
  }, [adminUser, toast]);

  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      toast({
        title: "Order Status Updated",
        description: `Order ${orderId.substring(0,8)} status changed to ${newStatus}.`,
        variant: "default",
      });
    } catch (error) {
      console.error("Failed to update order status:", error);
      toast({ title: "Status Update Failed", description: String(error), variant: "destructive" });
    }
  };

  const filteredOrders = useMemo(() => {
    return orders
      .filter((order) => statusFilter === "all" || order.status === statusFilter)
      .filter((order) => {
        const search = searchTerm.toLowerCase();
        return (
          order.id.toLowerCase().includes(search) ||
          order.restaurantName.toLowerCase().includes(search) ||
          (order.deliveryAddress && order.deliveryAddress.toLowerCase().includes(search)) ||
          order.userId.toLowerCase().includes(search)
        );
      });
  }, [orders, searchTerm, statusFilter]);

  if (authLoading || (isLoggedIn && !adminUser?.isAdmin && loadingOrders)) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Orders...</p>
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

  return (
    <div className="container py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold font-headline text-primary flex items-center gap-2">
          <ListOrdered className="h-8 w-8" /> Order Management
        </h1>
        <p className="text-muted-foreground mt-1">Monitor, filter, and update all customer orders.</p>
      </header>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>All Orders ({filteredOrders.length})</CardTitle>
          <CardDescription>Review and manage orders. Updates are real-time.</CardDescription>
          <div className="flex flex-col md:flex-row gap-4 mt-4">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by Order ID, Restaurant, Customer..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-muted-foreground" />
              <Select
                value={statusFilter}
                onValueChange={(value) => setStatusFilter(value as OrderStatus | "all")}
              >
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {orderStatusList.map((status) => (
                    <SelectItem key={status} value={status} className="capitalize">
                      {status.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
               {statusFilter !== "all" && (
                <Button variant="ghost" size="icon" onClick={() => setStatusFilter("all")}>
                  <XCircle className="h-5 w-5 text-muted-foreground hover:text-destructive" />
                  <span className="sr-only">Clear filter</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loadingOrders && orders.length === 0 ? (
            <div className="flex justify-center items-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <p className="text-center text-muted-foreground py-10">
              No orders found matching your criteria, or no orders placed yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Customer (User ID)</TableHead>
                    <TableHead>Restaurant</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.id.substring(0, 8)}...</TableCell>
                      <TableCell>{order.userId.substring(0,10)}...</TableCell>
                      <TableCell>{order.restaurantName}</TableCell>
                      <TableCell>{format(new Date(order.orderDate), "PPp")}</TableCell>
                      <TableCell>${order.totalAmount.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            order.status === 'cancelled' ? 'destructive' : 
                            order.status === 'delivered' ? 'default' : 
                            'secondary'
                          } 
                          className="capitalize"
                        >
                          {order.status.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="outline" size="sm" className="hover:border-primary" asChild>
                          <Link href={`/orders/${order.id}`} target="_blank">
                            <Eye className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Details</span>
                          </Link>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" className="hover:border-accent">
                              <Edit3 className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Update Status</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {orderStatusList.map((status) => (
                              <DropdownMenuItem
                                key={status}
                                onClick={() => handleStatusUpdate(order.id, status)}
                                disabled={order.status === status}
                                className="capitalize"
                              >
                                {status.replace(/_/g, " ")}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
