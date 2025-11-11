
"use client";

import Link from "next/link";
import { useEffect, useState, useMemo, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { agentAcceptOrder, agentRejectOrder, agentUpdateOrderStatus, agentClaimOrder } from "@/data/db";
import type { Order, OrderStatus } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShieldAlert, Bike, PackageSearch, User, MapPin, Check, X, Briefcase, History, DollarSign, ListChecks, Landmark, Store, PackagePlus } from "lucide-react";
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
import { useFirestore } from "@/firebase";
import Image from "next/image";
import AgentHero from "@/components/Assets/delivery-agent-hero-section.png";
import { motion, AnimatePresence } from "framer-motion";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";


const FADE_DURATION_MS = 700;
const TYPEWRITER_SPEED = 50;
const PAUSE_DURATION = 3500;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 },
  exit: { scale: 0.9, opacity: 0, transition: { duration: 0.2 } },
};

const getHistoryBadgeVariant = (status: OrderStatus) => {
  switch (status) {
    case 'cancelled':
      return 'destructive';
    case 'delivered':
      return 'default';
    default:
      return 'secondary';
  }
};


export default function AgentDashboardPage() {
  const { user, isLoggedIn, loading: authLoading, isAgent } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();
  
  const [assignedOrders, setAssignedOrders] = useState<Order[]>([]);
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  
  const [loadingAssigned, setLoadingAssigned] = useState(true);
  const [loadingAvailable, setLoadingAvailable] = useState(true);

  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);
  
  // Typewriter effect state
  const [textIndex, setTextIndex] = useState(0);
  const [displayedSubtitle, setDisplayedSubtitle] = useState('');
  const [isHeadlineFading, setIsHeadlineFading] = useState(false);
  
  const typingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cycleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const dynamicTexts = useMemo(() => [
    {
        headline: `Welcome, ${user?.fullName || 'Agent'}!`,
        subtitle: "This is your mission control. Every delivery you make helps local businesses thrive. Let's hit the road!",
    },
    {
        headline: "On the Road to Success",
        subtitle: "Each trip is a step forward. Keep moving, keep earning, and keep making a difference in your community.",
    },
    {
        headline: "The Heartbeat of the City",
        subtitle: "You navigate the streets with skill and purpose, keeping the city's hunger at bay. Ride on!",
    },
    {
        headline: "Master of the Last Mile",
        subtitle: "From the restaurant's kitchen to the customer's door, you are the final, crucial link. Thank you for your work.",
    },
  ], [user]);
  
  useEffect(() => {
    const startTypewriter = () => {
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
      const targetSubtitle = dynamicTexts[textIndex].subtitle;
      let charIndex = 0;
      setDisplayedSubtitle('');

      typingIntervalRef.current = setInterval(() => {
        if (charIndex < targetSubtitle.length) {
          setDisplayedSubtitle((prev) => prev + targetSubtitle.charAt(charIndex));
          charIndex++;
        } else {
          if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
          cycleTimeoutRef.current = setTimeout(startNextCycle, PAUSE_DURATION);
        }
      }, TYPEWRITER_SPEED);
    };

    const startNextCycle = () => {
      setIsHeadlineFading(true);
      setTimeout(() => {
        setTextIndex((prevIndex) => (prevIndex + 1) % dynamicTexts.length);
        setIsHeadlineFading(false);
      }, FADE_DURATION_MS);
    };

    startTypewriter();

    return () => {
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
      if (cycleTimeoutRef.current) clearTimeout(cycleTimeoutRef.current);
    };
  }, [textIndex, dynamicTexts]);

  const isTyping = useMemo(() => {
    if (!dynamicTexts[textIndex]) return false;
    return displayedSubtitle.length < dynamicTexts[textIndex].subtitle.length;
  }, [displayedSubtitle, textIndex, dynamicTexts]);


  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/agent/dashboard");
      } else if (!isAgent) {
        router.replace("/");
      }
    }
  }, [authLoading, isLoggedIn, isAgent, router]);

  // Listener for orders explicitly assigned to this agent
  useEffect(() => {
    if (user && isAgent && firestore) {
      setLoadingAssigned(true);
      const ordersCol = collection(firestore, "orders");
      const q = query(ordersCol, where("agentId", "==", user.uid));

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const fetchedOrders = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            orderDate: (data.orderDate as Timestamp).toDate(),
            updatedAt: data.updatedAt ? (data.updatedAt as Timestamp).toDate() : undefined,
          } as Order;
        }).sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
        
        setAssignedOrders(fetchedOrders);
        setLoadingAssigned(false);
      }, (error) => {
        const permissionError = new FirestorePermissionError({
            path: `orders where agentId == ${user.uid}`,
            operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
        setLoadingAssigned(false);
      });
      return () => unsubscribe();
    }
  }, [user, isAgent, firestore]);
  
  // Listener for publicly available orders
  useEffect(() => {
     if (user && isAgent && firestore) {
      setLoadingAvailable(true);
      const ordersCol = collection(firestore, "orders");
      // This query is now more specific: it only gets orders that are ready AND have no agent.
      const q = query(ordersCol, 
        where("status", "==", "ready_for_pickup"),
        where("agentId", "==", null)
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

        setAvailableOrders(fetchedOrders);
        setLoadingAvailable(false);
      }, (error) => {
        const permissionError = new FirestorePermissionError({
            path: `orders where status == ready_for_pickup and agentId == null`,
            operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
        setLoadingAvailable(false);
      });
      return () => unsubscribe();
    }
  }, [user, isAgent, firestore]);

  const { requests, activeDeliveries, historicalDeliveries } = useMemo(() => {
    const requests = assignedOrders.filter(o => o.status === 'pending_agent_acceptance');
    const activeDeliveries = assignedOrders.filter(o => 
      !['pending_agent_acceptance', 'delivered', 'cancelled'].includes(o.status)
    );
    const historicalDeliveries = assignedOrders.filter(o => 
      ['delivered', 'cancelled'].includes(o.status)
    );
    return { requests, activeDeliveries, historicalDeliveries };
  }, [assignedOrders]);

  const handleAcceptOrder = async (orderId: string) => {
    if (!user || !firestore) return;
    setProcessingOrderId(orderId);
    try {
      await agentAcceptOrder(firestore, orderId, user.uid);
      toast({ title: "Order Accepted!", description: "The delivery has been added to your active deliveries.", variant: "default" });
    } catch (error) {
      toast({ title: "Failed to accept order", description: String(error), variant: "destructive" });
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleRejectOrder = async (orderId: string) => {
    if (!user || !firestore) return;
    setProcessingOrderId(orderId);
    try {
      await agentRejectOrder(firestore, orderId, user.uid);
      toast({ title: "Order Rejected", description: "The order has been returned to the assignment pool.", variant: "default" });
    } catch (error) {
      toast({ title: "Failed to reject order", description: String(error), variant: "destructive" });
    } finally {
      setProcessingOrderId(null);
    }
  };
  
  const handleClaimOrder = async (order: Order) => {
    if (!user || !firestore) return;
    setProcessingOrderId(order.id);
    try {
      await agentClaimOrder(firestore, order.id, user);
      toast({
        title: "Order Claimed!",
        description: `Order #${order.id} is now in your active deliveries.`,
        variant: "default",
      });
    } catch (error: any) {
      toast({ title: "Failed to claim order", description: error.message || String(error), variant: "destructive" });
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    if (!user || !firestore) return;
    setProcessingOrderId(orderId);
    try {
      await agentUpdateOrderStatus(firestore, orderId, user.uid, newStatus);
      toast({
        title: "Order Status Updated",
        description: `Order status changed to ${newStatus.replace(/_/g, " ")}.`,
        variant: "default",
      });
    } catch (error: any) {
      console.error("Failed to update order status:", error);
      toast({ title: "Status Update Failed", description: error.message || String(error), variant: "destructive" });
    } finally {
      setProcessingOrderId(null);
    }
  };
  
  const dashboardLoading = authLoading || loadingAssigned;

  if (dashboardLoading && !user) {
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
    <>
      {/* Agent Hero Section */}
      <section className="bg-gradient-to-r from-gray-900 to-gray-700 text-white">
        <div className="container grid md:grid-cols-2 gap-8 items-center py-12 md:py-20">
          <div className="text-center md:text-left">
             <h1 className={`text-4xl md:text-5xl font-bold font-headline mb-4 text-secondary transition-opacity duration-700 ${isHeadlineFading ? 'opacity-0' : 'opacity-100'}`}>
               {dynamicTexts[textIndex].headline}
             </h1>
             <p className="text-lg md:text-xl text-gray-200 mb-6 min-h-[84px]">
               {displayedSubtitle}
               <span className={`inline-block ml-1 transition-opacity duration-300 ${isTyping ? 'animate-pulse opacity-100' : 'opacity-0'}`}>|</span>
             </p>
             <blockquote className="border-l-4 border-primary pl-4 italic text-primary">
                "Speed, safety, and a smile. That's the SwiftBites way."
             </blockquote>
          </div>
          <div className="flex justify-center">
             <Image 
                src={AgentHero}
                alt="Delivery agent on a scooter, ready for a delivery"
                width={450}
                height={450}
                className="object-contain"
                priority
                data-ai-hint="delivery agent"
             />
          </div>
        </div>
      </section>

      <div className="container py-8">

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

        {dashboardLoading && availableOrders.length === 0 ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-12">
          
            {/* Available for Pickup Section */}
            <section>
              <h2 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2">
                <PackagePlus className="h-7 w-7 text-accent" /> Available for Pickup ({availableOrders.length})
              </h2>
              {loadingAvailable ? (
                 <div className="flex items-center justify-center py-10"><Loader2 className="h-8 w-8 animate-spin" /></div>
              ) : (
                <motion.div 
                  className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <AnimatePresence>
                    {availableOrders.length > 0 ? availableOrders.map(order => (
                      <motion.div key={order.id} layout variants={itemVariants} initial="hidden" animate="visible" exit="exit">
                        <Card className="shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col bg-accent/10 border-accent animate-pulse-slow h-full">
                          <CardHeader>
                            <CardTitle className="text-lg font-headline">Order #{order.id.substring(0,8)}</CardTitle>
                            <CardDescription>
                              From: <span className="font-semibold text-primary">{order.restaurantName}</span>
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="flex-grow space-y-3">
                             <div className="flex items-start gap-2 text-sm">
                                <Store className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                                <p className="font-semibold">{order.restaurantAddress || 'N/A'}</p>
                            </div>
                            <div className="flex items-start gap-2 text-sm">
                              <MapPin className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                              <p className="font-semibold">{order.deliveryAddress}</p>
                            </div>
                            <p className="text-sm text-muted-foreground pt-2">Ready at: {format(new Date(order.updatedAt || order.orderDate), "h:mm a")}</p>
                             <p className="font-semibold">Total: ${order.totalAmount.toFixed(2)}</p>
                          </CardContent>
                          <CardFooter>
                            <Button onClick={() => handleClaimOrder(order)} className="w-full" disabled={processingOrderId === order.id}>
                              {processingOrderId === order.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                              Claim Delivery
                            </Button>
                          </CardFooter>
                        </Card>
                      </motion.div>
                    )) : (
                       <AnimatePresence>
                        <motion.p layout variants={itemVariants} className="text-muted-foreground pl-2 col-span-full">No jobs available right now. Check back soon!</motion.p>
                      </AnimatePresence>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </section>

            <Separator />
          
            {/* New Delivery Requests Section (Assigned by Admin) */}
            <section>
              <h2 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2">
                <PackageSearch className="h-7 w-7 text-primary" /> Your Assigned Requests ({requests.length})
              </h2>
               <motion.div 
                  className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <AnimatePresence>
                    {requests.length > 0 ? requests.map(order => (
                      <motion.div key={order.id} layout variants={itemVariants} initial="hidden" animate="visible" exit="exit">
                        <Card className="shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col bg-primary/5 h-full">
                          <CardHeader>
                            <CardTitle className="text-lg font-headline">Order #{order.id}</CardTitle>
                            <CardDescription>
                              From: <span className="font-semibold text-primary">{order.restaurantName}</span>
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="flex-grow space-y-3">
                             <div className="flex items-start gap-2 text-sm">
                                <Store className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                                 <p className="font-semibold">{order.restaurantAddress || 'N/A'}</p>
                            </div>
                            <div className="flex items-start gap-2 text-sm">
                              <MapPin className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                              <p className="font-semibold">{order.deliveryAddress}</p>
                            </div>
                            <p className="text-sm text-muted-foreground pt-2">
                              Assigned: {format(new Date(order.updatedAt || order.orderDate), "MMM d, h:mm a")}
                            </p>
                             <p className="font-semibold">Total: ${order.totalAmount.toFixed(2)}</p>
                          </CardContent>
                          <CardFooter className="flex justify-between gap-2">
                            <Button onClick={() => handleAcceptOrder(order.id)} className="w-full" disabled={processingOrderId === order.id}>
                               {processingOrderId === order.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                               Accept
                            </Button>
                            <Button onClick={() => handleRejectOrder(order.id)} variant="destructive" className="w-full" disabled={processingOrderId === order.id}>
                              {processingOrderId === order.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <X className="mr-2 h-4 w-4" />}
                              Reject
                            </Button>
                          </CardFooter>
                        </Card>
                      </motion.div>
                    )) : (
                      <AnimatePresence>
                        <motion.p layout variants={itemVariants} className="text-muted-foreground pl-2 col-span-full">No new requests assigned directly to you.</motion.p>
                      </AnimatePresence>
                    )}
                  </AnimatePresence>
                </motion.div>
            </section>

            <Separator />

            {/* Active Deliveries Section */}
            <section>
              <h2 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2">
                 <Briefcase className="h-7 w-7 text-primary" /> My Active Deliveries ({activeDeliveries.length})
              </h2>
                <motion.div 
                  className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <AnimatePresence>
                    {activeDeliveries.length > 0 ? activeDeliveries.map((order) => (
                      <motion.div key={order.id} layout variants={itemVariants} initial="hidden" animate="visible" exit="exit">
                        <Card className="shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col h-full">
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
                                <p className="font-semibold text-sm">{order.restaurantAddress || 'N/A'}</p>
                            </div>
                            <div className="flex items-start gap-2 text-sm">
                                <MapPin className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                                <p className="font-semibold text-sm">{order.deliveryAddress}</p>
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
                                <Button disabled={processingOrderId === order.id}>
                                  {processingOrderId === order.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                  Update Status
                                </Button>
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
                      </motion.div>
                    )) : (
                       <AnimatePresence>
                         <motion.p layout variants={itemVariants} className="text-muted-foreground pl-2 col-span-full">You have no active deliveries.</motion.p>
                      </AnimatePresence>
                    )}
                  </AnimatePresence>
                </motion.div>
            </section>
            
            <Separator />
            
            {/* Historical Deliveries Section */}
            <section>
              <h2 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2">
                <History className="h-7 w-7 text-primary" /> Delivery History
              </h2>
              {loadingAssigned ? (
                <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin" /></div>
              ) : historicalDeliveries.length > 0 ? (
                <Card>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Order ID</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Restaurant</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Earnings</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {historicalDeliveries.map(order => (
                          <TableRow key={order.id}>
                            <TableCell className="font-mono text-xs">{order.id}</TableCell>
                            <TableCell>{format(new Date(order.orderDate), 'PP')}</TableCell>
                            <TableCell>{order.restaurantName}</TableCell>
                            <TableCell>
                              <Badge variant={getHistoryBadgeVariant(order.status)} className="capitalize">
                                {order.status.replace(/_/g, ' ')}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-medium text-green-600">
                              {order.status === 'delivered' ? `$${(order.deliveryFeeForAgent || 0).toFixed(2)}` : '$0.00'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ) : (
                <p className="text-muted-foreground text-center py-4">No completed deliveries found in your history.</p>
              )}
            </section>

          </div>
        )}
      </div>
    </>
  );
}
