
"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { Timestamp, collection, onSnapshot, query, where } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import type { Order, Restaurant, OrderStatus } from "@/types";
import { getRestaurantsByOwnerId, restaurantUpdateOrderStatus } from "@/data/db";
import { useToast } from "@/hooks/use-toast";
import { ChefHat, Loader2, ShieldAlert, ListOrdered, Store, DollarSign, ClipboardList, Package, Utensils, Edit, ArrowRight, CheckCircle, CookingPot, ShoppingBag } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";
import Image from "next/image";
import ChefHeroImage from "@/components/Assets/chief_hero_section.png";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Link from "next/link";
import { motion, AnimatePresence } from 'framer-motion';


const FADE_DURATION_MS = 700;
const TYPEWRITER_SPEED = 50;
const PAUSE_DURATION = 3500;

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
  exit: { x: -50, opacity: 0 },
};

export default function RestaurantDashboardPage() {
  const { user, isLoggedIn, loading: authLoading, isRestaurantOwner } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();

  const [allRestaurants, setAllRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);
  
  const [textIndex, setTextIndex] = useState(0);
  const [displayedSubtitle, setDisplayedSubtitle] = useState('');
  const [isHeadlineFading, setIsHeadlineFading] = useState(false);
  
  const typingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cycleTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const dynamicTexts = useMemo(() => [
    {
        headline: `Welcome to your Command Center!`,
        subtitle: "Here you can manage live orders, update your menu, and watch your business grow. Let's make today a delicious success.",
    },
    {
        headline: "The Heart of Your Kitchen",
        subtitle: "Every order that comes through is a new opportunity to delight a customer. You're not just cooking, you're creating experiences.",
    },
    {
        headline: "Your Daily Snapshot",
        subtitle: "Track your performance, see which dishes are trending, and make data-driven decisions to boost your sales.",
    },
    {
        headline: "Seamless Operations, Happy Customers",
        subtitle: "From confirmation to 'Ready for Pickup', every step is streamlined so you can focus on what you do best: making incredible food.",
    },
  ], []);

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

    if (!loadingData && selectedRestaurant) {
        startTypewriter();
    }

    return () => {
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
      if (cycleTimeoutRef.current) clearTimeout(cycleTimeoutRef.current);
    };
  }, [textIndex, dynamicTexts, loadingData, selectedRestaurant]);

  const isTyping = useMemo(() => {
    if (!dynamicTexts[textIndex]) return false;
    return displayedSubtitle.length < dynamicTexts[textIndex].subtitle.length;
  }, [displayedSubtitle, textIndex, dynamicTexts]);

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/restaurant/dashboard");
      } else if (!isRestaurantOwner) {
        router.replace("/");
      }
    }
  }, [authLoading, isLoggedIn, isRestaurantOwner, router]);

  useEffect(() => {
    if (user && isRestaurantOwner && firestore) {
      const fetchRestaurants = async () => {
        setLoadingData(true);
        try {
          const ownedRestaurants = await getRestaurantsByOwnerId(firestore, user.uid);
          if (ownedRestaurants.length > 0) {
            setAllRestaurants(ownedRestaurants);
            const params = new URLSearchParams(window.location.search);
            const restaurantIdFromUrl = params.get('restaurantId');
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
  }, [user, isRestaurantOwner, toast, firestore]);

  useEffect(() => {
    if (!user || !isRestaurantOwner || !firestore) return;

    setLoadingOrders(true);
    // This query fetches all orders where the current user is the owner.
    // This is more secure and efficient as it relies on a single indexed field.
    const q = query(collection(firestore, 'orders'), where('ownerId', '==', user.uid));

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
        setOrders(fetchedOrders);
        setLoadingOrders(false);
      }, (error) => {
        console.error(`Error fetching real-time orders for owner ${user.uid}:`, error);
        toast({ title: 'Failed to load orders', description: 'There was a permission error fetching your orders. Please check your connection or contact support.', variant: 'destructive' });
        setLoadingOrders(false);
      }
    );

    return () => unsubscribe();
}, [user, isRestaurantOwner, toast, firestore]);


  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    if (!user) return;
    setProcessingOrderId(orderId);
    try {
      await restaurantUpdateOrderStatus(firestore, orderId, newStatus, user.uid);
      toast({
        title: "Order Status Updated!",
        description: `Order #${orderId.substring(0,5)}... moved to "${newStatus.replace(/_/g, ' ')}".`,
        variant: "default",
      });
    } catch (error: any) {
       toast({ title: "Update Failed", description: error.message, variant: "destructive" });
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleRestaurantChange = (restaurantId: string) => {
    const newSelected = allRestaurants.find(r => r.id === restaurantId);
    if (newSelected) {
      setSelectedRestaurant(newSelected);
      router.push(`/restaurant/dashboard?restaurantId=${restaurantId}`, { scroll: false });
    }
  };
  
  const {
    pendingOrders,
    preparingOrders,
    readyOrders,
    pastOrders,
    ordersForSelectedRestaurant,
  } = useMemo(() => {
    // Filter all fetched orders by the currently selected restaurant
    const relevantOrders = selectedRestaurant 
      ? orders.filter(o => o.restaurantId === selectedRestaurant.id)
      : [];
    
    const sorted = [...relevantOrders].sort((a, b) => new Date(a.orderDate).getTime() - new Date(b.orderDate).getTime());
    return {
      ordersForSelectedRestaurant: relevantOrders,
      pendingOrders: sorted.filter((o) => o.status === 'pending'),
      preparingOrders: sorted.filter((o) => ['confirmed', 'preparing'].includes(o.status)),
      readyOrders: sorted.filter((o) => o.status === 'ready_for_pickup'),
      pastOrders: sorted.filter((o) => ['delivered', 'cancelled'].includes(o.status)).sort((a,b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()),
    };
  }, [orders, selectedRestaurant]);

  const stats = useMemo(() => {
    const deliveredOrders = ordersForSelectedRestaurant.filter((o) => o.status === 'delivered');
    const totalRevenue = deliveredOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    return {
      totalRevenue,
      totalOrders: ordersForSelectedRestaurant.length,
      pendingOrders: pendingOrders.length,
    };
  }, [ordersForSelectedRestaurant, pendingOrders.length]);

  if (authLoading || loadingData) {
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
  
  if (!selectedRestaurant && !loadingData) {
     return (
       <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] text-center">
        <ChefHat className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-3xl font-bold font-headline">No Restaurant Found</h1>
        <p className="text-muted-foreground mt-2">Your account is not linked to a restaurant. Please contact an admin.</p>
      </div>
    );
  }

  return (
    <>
      <section className="bg-gradient-to-r from-gray-900 to-gray-700 text-white">
        <div className="container grid md:grid-cols-2 gap-8 items-center py-12 md:py-16">
          <div className="text-center md:text-left">
             <h1 className={`text-4xl md:text-5xl font-bold font-headline mb-4 text-secondary transition-opacity duration-700 ${isHeadlineFading ? 'opacity-0' : 'opacity-100'}`}>
               {dynamicTexts[textIndex].headline}
             </h1>
             <p className="text-lg md:text-xl text-gray-200 mb-6 min-h-[105px]">
               {displayedSubtitle}
               <span className={`inline-block ml-1 transition-opacity duration-300 ${isTyping ? 'animate-pulse opacity-100' : 'opacity-0'}`}>|</span>
             </p>
             <blockquote className="border-l-4 border-primary pl-4 italic text-primary">
                "Great food is the foundation of genuine happiness."
             </blockquote>
          </div>
          <div className="hidden md:flex justify-center">
             <Image 
                src={ChefHeroImage}
                alt="A professional chef preparing a dish in a modern kitchen"
                width={500}
                height={500}
                className="object-contain rounded-lg shadow-2xl"
                priority
                data-ai-hint="chef cooking"
             />
          </div>
        </div>
      </section>

      <div className="container py-8">
        <header className="mb-8 flex flex-col md:flex-row justify-between items-start gap-4">
          <div>
            <h1 className="text-4xl font-bold font-headline text-primary flex items-center gap-3">
              <ChefHat className="h-10 w-10" /> {selectedRestaurant?.name} Dashboard
            </h1>
            <p className="text-lg text-muted-foreground mt-2">
              Manage your incoming orders and kitchen workflow.
            </p>
          </div>
          <div className="flex gap-2">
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
            <Button asChild>
                <Link href={`/restaurant/manage?restaurantId=${selectedRestaurant?.id}`}>
                    <Edit className="mr-2 h-4 w-4"/> Manage Restaurant
                </Link>
            </Button>
          </div>
        </header>
        
        <section className="mb-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card className="shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">${stats.totalRevenue.toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground">From delivered orders</p>
              </CardContent>
          </Card>
          <Card className="shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                  <ClipboardList className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{stats.totalOrders}</div>
                  <p className="text-xs text-muted-foreground">All-time orders for this restaurant</p>
              </CardContent>
          </Card>
          <Card className="shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">New Orders Today</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{stats.pendingOrders}</div>
                  <p className="text-xs text-muted-foreground">Awaiting confirmation</p>
              </CardContent>
          </Card>
        </section>
        
        <Separator className="my-10" />

        <section>
          <CardTitle className="text-2xl font-headline flex items-center gap-2 mb-4">
            <ListOrdered className="h-7 w-7"/> Live Order Management
          </CardTitle>
          {loadingOrders ? (
             <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /> <p className="ml-2 text-muted-foreground">Fetching live orders...</p></div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* New Orders Column */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold font-headline flex items-center gap-2"><ShoppingBag className="h-5 w-5 text-blue-500" /> New Orders ({pendingOrders.length})</h3>
                <AnimatePresence>
                  {pendingOrders.length > 0 ? pendingOrders.map(order => (
                    <motion.div key={order.id} layout variants={itemVariants} initial="hidden" animate="visible" exit="exit">
                      <Card className="shadow-md bg-blue-500/5 border-blue-500/20">
                        <CardHeader>
                          <CardTitle className="text-base">Order #{order.id.substring(0, 5)}...</CardTitle>
                          <CardDescription>{format(order.orderDate, "h:mm a")}</CardDescription>
                        </CardHeader>
                        <CardContent className="text-sm space-y-1">
                          {order.items.map(item => <p key={item.menuItemId}>{item.quantity}x {item.name}</p>)}
                        </CardContent>
                        <CardFooter>
                          <Button className="w-full" size="sm" onClick={() => handleStatusUpdate(order.id, 'confirmed')} disabled={processingOrderId === order.id}>
                            {processingOrderId === order.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <><CheckCircle className="mr-2 h-4 w-4" /> Confirm Order</>}
                          </Button>
                        </CardFooter>
                      </Card>
                    </motion.div>
                  )) : <p className="text-sm text-muted-foreground text-center py-4">No new orders.</p>}
                </AnimatePresence>
              </div>

              {/* Preparing Column */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold font-headline flex items-center gap-2"><CookingPot className="h-5 w-5 text-amber-500" /> Preparing ({preparingOrders.length})</h3>
                 <AnimatePresence>
                  {preparingOrders.length > 0 ? preparingOrders.map(order => (
                    <motion.div key={order.id} layout variants={itemVariants} initial="hidden" animate="visible" exit="exit">
                      <Card className="shadow-md bg-amber-500/5 border-amber-500/20">
                        <CardHeader>
                          <CardTitle className="text-base">Order #{order.id.substring(0, 5)}...</CardTitle>
                           <CardDescription>
                            Status: <Badge variant="secondary" className="capitalize">{order.status.replace(/_/g, ' ')}</Badge>
                           </CardDescription>
                        </CardHeader>
                         <CardContent className="text-sm space-y-1">
                          {order.items.map(item => <p key={item.menuItemId}>{item.quantity}x {item.name}</p>)}
                        </CardContent>
                        <CardFooter>
                          <Button className="w-full" size="sm" onClick={() => handleStatusUpdate(order.id, 'ready_for_pickup')} disabled={processingOrderId === order.id}>
                            {processingOrderId === order.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <><ArrowRight className="mr-2 h-4 w-4" /> Ready for Pickup</>}
                          </Button>
                        </CardFooter>
                      </Card>
                    </motion.div>
                  )) : <p className="text-sm text-muted-foreground text-center py-4">No orders being prepared.</p>}
                </AnimatePresence>
              </div>

              {/* Ready for Pickup Column */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold font-headline flex items-center gap-2"><Package className="h-5 w-5 text-green-500" /> Ready for Pickup ({readyOrders.length})</h3>
                 <AnimatePresence>
                  {readyOrders.length > 0 ? readyOrders.map(order => (
                    <motion.div key={order.id} layout variants={itemVariants} initial="hidden" animate="visible" exit="exit">
                      <Card className="shadow-md bg-green-500/5 border-green-500/20">
                         <CardHeader>
                           <CardTitle className="text-base">Order #{order.id.substring(0, 5)}...</CardTitle>
                           <CardDescription>Awaiting agent pickup.</CardDescription>
                         </CardHeader>
                          <CardContent className="text-sm space-y-1">
                          {order.items.map(item => <p key={item.menuItemId}>{item.quantity}x {item.name}</p>)}
                        </CardContent>
                      </Card>
                    </motion.div>
                  )) : <p className="text-sm text-muted-foreground text-center py-4">No orders ready for pickup.</p>}
                </AnimatePresence>
              </div>
            </div>
          )}
        </section>

        <Separator className="my-10" />
        
        <Card>
            <CardHeader>
                <CardTitle className="text-2xl font-headline flex items-center gap-2">
                    <ListOrdered className="h-7 w-7"/> Full Order History
                </CardTitle>
                <CardDescription>Full history of your restaurant's completed or cancelled orders.</CardDescription>
            </CardHeader>
            <CardContent>
                {loadingOrders ? (
                    <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                ) : pastOrders.length === 0 ? (
                    <div className="text-center py-8">
                        <Utensils className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                        <p className="text-muted-foreground">No completed orders found for this restaurant yet.</p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Order ID</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Items</TableHead>
                                <TableHead>Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pastOrders.map(order => (
                                <TableRow key={order.id}>
                                    <TableCell className="font-mono text-xs">{order.id}</TableCell>
                                    <TableCell>{format(new Date(order.orderDate), "PPp")}</TableCell>
                                    <TableCell>
                                        <Badge variant={getBadgeVariant(order.status)} className="capitalize">{order.status.replace(/_/g, ' ')}</Badge>
                                    </TableCell>
                                    <TableCell>{order.items.reduce((acc, item) => acc + item.quantity, 0)}</TableCell>
                                    <TableCell>${order.totalAmount.toFixed(2)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
      </div>
    </>
  );
}

    