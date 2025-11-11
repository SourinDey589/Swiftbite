
"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { Timestamp, collection, onSnapshot, query, orderBy as firestoreOrderBy } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { updateOrderStatus, assignAgentToOrder, getAvailableAgents } from "@/data/db";
import type { Order, OrderStatus, User } from "@/types";
import { orderStatusList } from "@/types";
import { Loader2, ShieldAlert, ListOrdered, Search, Eye, Edit3, Filter, XCircle, UserPlus, Bike } from "lucide-react";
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
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const getBadgeVariant = (status: OrderStatus) => {
  switch (status) {
    case 'cancelled':
      return 'destructive';
    case 'delivered':
      return 'default';
    case 'pending_agent_acceptance':
      return 'outline';
    case 'out_for_delivery':
    case 'preparing':
      return 'secondary';
    case 'ready_for_pickup':
        return 'default'
    default:
      return 'secondary';
  }
};

export default function AdminOrdersPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading, isAdmin } // Use isAdmin from context
    = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");

  const [isAssignAgentDialogOpen, setIsAssignAgentDialogOpen] = useState(false);
  const [selectedOrderForAssignment, setSelectedOrderForAssignment] = useState<Order | null>(null);
  const [availableAgents, setAvailableAgents] = useState<User[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/orders");
      } else if (!isAdmin) { // Check derived isAdmin
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router, isAdmin]);

  useEffect(() => {
    if (isAdmin && firestore) { // Check derived isAdmin
      setLoadingOrders(true);
      const ordersCol = collection(firestore, "orders");
      const q = query(ordersCol, firestoreOrderBy("orderDate", "desc"));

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
      return () => unsubscribe();
    }
  }, [isAdmin, toast, firestore]);

  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await updateOrderStatus(firestore, orderId, newStatus);
      toast({
        title: "Order Status Updated",
        description: `Order ${orderId} status changed to ${newStatus}.`,
        variant: "default",
      });
    } catch (error) {
      console.error("Failed to update order status:", error);
      toast({ title: "Status Update Failed", description: String(error), variant: "destructive" });
    }
  };

  const openAssignAgentDialog = async (order: Order) => {
    setSelectedOrderForAssignment(order);
    setIsAssignAgentDialogOpen(true);
    setLoadingAgents(true);
    try {
      const agents = await getAvailableAgents(firestore);
      setAvailableAgents(agents.filter(agent => agent.availabilityStatus !== 'on_delivery')); // Basic filter
    } catch (error) {
      toast({ title: "Failed to load agents", description: String(error), variant: "destructive" });
      setAvailableAgents([]);
    } finally {
      setLoadingAgents(false);
    }
  };

  const handleAssignAgent = async (agent: User) => {
    if (!selectedOrderForAssignment) return;
    try {
      await assignAgentToOrder(firestore, selectedOrderForAssignment.id, agent.uid, agent.fullName || agent.displayName || agent.email || "Unknown Agent");
      toast({
        title: "Agent Assigned",
        description: `${agent.fullName || agent.email} has been assigned to order ${selectedOrderForAssignment.id}. The agent needs to accept the request.`,
        variant: "default",
      });
      setIsAssignAgentDialogOpen(false);
      setSelectedOrderForAssignment(null);
    } catch (error) {
      console.error("Failed to assign agent:", error);
      toast({ title: "Agent Assignment Failed", description: String(error), variant: "destructive" });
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
          order.userId.toLowerCase().includes(search) ||
          (order.agentName && order.agentName.toLowerCase().includes(search))
        );
      });
  }, [orders, searchTerm, statusFilter]);

  if (authLoading || (isLoggedIn && !isAdmin && loadingOrders)) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Orders...</p>
      </div>
    );
  }

  if (!isLoggedIn || !isAdmin) {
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
                placeholder="Search by Order ID, Restaurant, Customer, Agent..."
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
                <SelectTrigger className="w-full md:w-[220px]">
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
                    <TableHead>Assigned Agent</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs">{order.id}</TableCell>
                      <TableCell>{order.userId.substring(0,10)}...</TableCell>
                      <TableCell>{order.restaurantName}</TableCell>
                      <TableCell>{format(new Date(order.orderDate), "PPp")}</TableCell>
                      <TableCell>${order.totalAmount.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={getBadgeVariant(order.status)}
                          className="capitalize"
                        >
                          {order.status.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>{order.agentName || <span className="text-muted-foreground">N/A</span>}</TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button variant="outline" size="sm" className="hover:border-primary" asChild>
                          <Link href={`/orders/${order.id}`} target="_blank">
                            <Eye className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Details</span>
                          </Link>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" className="hover:border-accent">
                              <Edit3 className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Manage</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                             {['confirmed', 'preparing', 'ready_for_pickup'].includes(order.status) && !order.agentId && (
                                <DropdownMenuItem onClick={() => openAssignAgentDialog(order)}>
                                    <Bike className="mr-2 h-4 w-4" /> Assign Agent
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel>Update Status</DropdownMenuLabel>
                            <DropdownMenuSeparator />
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

      {/* Assign Agent Dialog */}
      <Dialog open={isAssignAgentDialogOpen} onOpenChange={setIsAssignAgentDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Assign Delivery Agent</DialogTitle>
            <DialogDescription>
              Select an available agent for order #{selectedOrderForAssignment?.id}.
            </DialogDescription>
          </DialogHeader>
          {loadingAgents ? (
            <div className="flex justify-center items-center h-24">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : availableAgents.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No available agents found.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto py-2">
              {availableAgents.map(agent => (
                <Button
                  key={agent.uid}
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleAssignAgent(agent)}
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  {agent.fullName || agent.displayName || agent.email} (ID: {agent.customId || agent.uid.substring(0,6)})
                </Button>
              ))}
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">Cancel</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

    