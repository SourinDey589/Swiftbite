
"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { firestore, Timestamp } from "@/lib/firebase-config";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import type { Order, Restaurant, OrderStatus } from "@/types";
import { getRestaurantsByOwnerId, restaurantUpdateOrderStatus } from "@/data/db";
import { useToast } from "@/hooks/use-toast";
import { ChefHat, Loader2, ShieldAlert, ListOrdered, CheckCircle, XCircle, CookingPot, Bike, Store, DollarSign, ClipboardList, Package, Utensils, ChevronsUpDown } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Image from "next/image";
import ChefHeroImage from "@/components/Assets/chief_hero_section.png";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";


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


export default function RestaurantDashboardPage() {
  const { user, isLoggedIn, loading: authLoading, isRestaurantOwner } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [allRestaurants, setAllRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  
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

  // Auth check
  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/restaurant/dashboard");
      } else if (!isRestaurantOwner) {
        router.replace("/");
      }
    }
  }, [authLoading, isLoggedIn, isRestaurantOwner, router]);

  // Fetch all restaurants for the owner
  useEffect(() => {
    if (user && isRestaurantOwner) {
      const fetchRestaurants = async () => {
        setLoadingData(true);
        try {
          const ownedRestaurants = await getRestaurantsByOwnerId(user.uid);
          if (ownedRestaurants.length > 0) {
            setAllRestaurants(ownedRestaurants);
            setSelectedRestaurant(ownedRestaurants[0]);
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
  }, [user, isRestaurantOwner, toast]);

  // Listen for ALL orders for the owner, then filter on the client.
  useEffect(() => {
    if (!user || !isRestaurantOwner) {
      setOrders([]);
      setLoadingOrders(false);
      return;
    }
    
    setLoadingOrders(true);
    const q = query(collection(firestore, 'orders'), where('ownerId', '==', user.uid));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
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
      },
      (error) => {
        console.error(`Error fetching real-time orders for owner ${user.uid}:`, error);
        toast({ title: 'Failed to load orders', description: 'You may not have permission to view these orders. Check security rules.', variant: 'destructive' });
        setLoadingOrders(false);
      }
    );

    return () => unsubscribe();
  }, [user, isRestaurantOwner, toast]);


  const handleRestaurantChange = (restaurantId: string) => {
    const newSelected = allRestaurants.find(r => r.id === restaurantId);
    if (newSelected) {
      setSelectedRestaurant(newSelected);
    }
  };
  
  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    if (!selectedRestaurant) return;
    try {
        await restaurantUpdateOrderStatus(orderId, selectedRestaurant.id, newStatus);
        toast({
            title: "Order Updated",
            description: `Status changed to ${newStatus.replace(/_/g, " ")}.`,
            variant: "default",
        });
    } catch (error: any) {
        toast({ title: "Update Failed", description: error.message || String(error), variant: "destructive" });
    }
  };

  const filteredOrdersForSelectedRestaurant = useMemo(() => {
    if (!selectedRestaurant) return [];
    return orders.filter(o => o.restaurantId === selectedRestaurant.id)
                 .sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
  }, [orders, selectedRestaurant]);

  const { newOrders, preparingOrders, activeOrders, completedOrders } = useMemo(() => {
    const newOrders = filteredOrdersForSelectedRestaurant.filter(o => o.status === 'pending');
    const preparingOrders = filteredOrdersForSelectedRestaurant.filter(o => ['confirmed', 'preparing'].includes(o.status));
    const activeOrders = filteredOrdersForSelectedRestaurant.filter(o => ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'pending_agent_acceptance', 'out_for_delivery'].includes(o.status));
    const completedOrders = filteredOrdersForSelectedRestaurant.filter(o => ['delivered', 'cancelled'].includes(o.status));
    return { newOrders, preparingOrders, activeOrders, completedOrders };
  }, [filteredOrdersForSelectedRestaurant]);

  const stats = useMemo(() => {
    if (!filteredOrdersForSelectedRestaurant) {
      return { totalRevenue: 0, totalOrders: 0, pendingOrders: 0 };
    }
    const deliveredOrders = filteredOrdersForSelectedRestaurant.filter((o) => o.status === 'delivered');
    const totalRevenue = deliveredOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const totalOrders = filteredOrdersForSelectedRestaurant.length;
    const pendingOrdersCount = filteredOrdersForSelectedRestaurant.filter(o => o.status === 'pending').length;

    return {
      totalRevenue,
      totalOrders,
      pendingOrders: pendingOrdersCount,
    };
  }, [filteredOrdersForSelectedRestaurant]);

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
  
  const renderKitchenOrderCard = (order: Order) => (
    <Card key={order.id} className="shadow-lg">
        <CardHeader>
            <CardTitle>Order #{order.id.slice(-6)}</CardTitle>
            <CardDescription>{format(new Date(order.orderDate), "PPp")}</CardDescription>
        </CardHeader>
        <CardContent>
            <ul className="space-y-1">
                {order.items.map(item => <li key={item.menuItemId} className="flex justify-between"><span>{item.quantity} x {item.name}</span> <span>${(item.price * item.quantity).toFixed(2)}</span></li>)}
            </ul>
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
            {order.status === 'pending' && (
              <div className="flex w-full gap-2">
                <Button className="w-full" onClick={() => handleStatusUpdate(order.id, 'confirmed')}><CheckCircle className="mr-2 h-4 w-4"/>Confirm</Button>
                <Button className="w-full" variant="destructive" onClick={() => handleStatusUpdate(order.id, 'cancelled')}><XCircle className="mr-2 h-4 w-4"/>Reject</Button>
              </div>
            )}
             {order.status === 'confirmed' && (
              <Button size="sm" className="w-full" onClick={() => handleStatusUpdate(order.id, 'preparing')}><CookingPot className="mr-2 h-4 w-4"/> Start Preparing</Button>
            )}
            {order.status === 'preparing' && (
              <Button size="sm" className="w-full" onClick={() => handleStatusUpdate(order.id, 'ready_for_pickup')}><Bike className="mr-2 h-4 w-4"/> Ready for Pickup</Button>
            )}
        </CardFooter>
    </Card>
  );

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
        
        <section className="mb-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="lg:col-span-1 shadow-lg">
              <CardHeader>
                  <CardTitle className="text-lg font-headline flex items-center gap-2">
                      <Store className="h-6 w-6 text-primary" /> Restaurant Info
                  </CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                  <p className="font-semibold">{selectedRestaurant?.name}</p>
                  <p className="text-muted-foreground text-xs">{selectedRestaurant?.address}</p>
                  <Separator className="my-2"/>
                  <p className="text-xs text-muted-foreground">Dashboard for</p>
                  <p>{user?.fullName || user?.email}</p>
              </CardContent>
          </Card>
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
                  <p className="text-xs text-muted-foreground">All-time orders received</p>
              </CardContent>
          </Card>
          <Card className="shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{stats.pendingOrders}</div>
                  <p className="text-xs text-muted-foreground">Awaiting confirmation</p>
              </CardContent>
          </Card>
        </section>

        <Separator className="my-10" />
        
        <Tabs defaultValue="kitchen">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="kitchen">Kitchen View</TabsTrigger>
              <TabsTrigger value="all_orders">All Orders</TabsTrigger>
            </TabsList>
            <TabsContent value="kitchen" className="mt-6">
                {loadingOrders ? (
                    <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                            <h2 className="text-2xl font-bold font-headline mb-4">New Orders ({newOrders.length})</h2>
                            {newOrders.length === 0 ? (
                                <p className="text-muted-foreground text-center py-10 border-2 border-dashed rounded-lg">No new orders.</p>
                            ) : (
                                <div className="space-y-4">
                                    {newOrders.map(renderKitchenOrderCard)}
                                </div>
                            )}
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold font-headline mb-4">Preparing ({preparingOrders.length})</h2>
                            {preparingOrders.length === 0 ? (
                                <p className="text-muted-foreground text-center py-10 border-2 border-dashed rounded-lg">No orders being prepared.</p>
                            ) : (
                                <div className="space-y-4">
                                    {preparingOrders.map(renderKitchenOrderCard)}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </TabsContent>
            <TabsContent value="all_orders" className="mt-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-2xl font-headline flex items-center gap-2">
                            <ListOrdered className="h-7 w-7"/> Full Order History
                        </CardTitle>
                        <CardDescription>Full history of your restaurant's orders.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loadingOrders ? (
                            <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                        ) : filteredOrdersForSelectedRestaurant.length === 0 ? (
                            <div className="text-center py-8">
                                <Utensils className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                                <p className="text-muted-foreground">No orders found for this restaurant yet.</p>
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
                                    {filteredOrdersForSelectedRestaurant.map(order => (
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
            </TabsContent>
        </Tabs>
        
      </div>
    </>
  );
}
