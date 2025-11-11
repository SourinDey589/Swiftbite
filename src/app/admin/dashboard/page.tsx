
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import AdminHeroImage from "@/components/Assets/Admin_Hero_Section.png";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Loader2, ShieldAlert, Users, Store, ClipboardList, UserCog, DollarSign, LineChart, BellRing, Star, MessageSquare } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getAllOrdersForAdmin, getAllUsers, getRestaurants, getPendingRestaurantApplications, getRecentReviews } from "@/data/db";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { motion, AnimatePresence } from 'framer-motion';
import type { Review } from "@/types";
import { format, formatDistanceToNow } from "date-fns";
import { useFirestore } from "@/firebase";

interface MonthlySales {
  name: string;
  total: number;
}

const FADE_DURATION_MS = 700;
const TYPEWRITER_SPEED = 50;
const PAUSE_DURATION = 3500;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 100,
      damping: 10,
    },
  },
};

const StarRatingDisplay = ({ rating }: { rating: number }) => (
    <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
            <Star key={i} className={`h-4 w-4 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
        ))}
    </div>
);

export default function AdminDashboardPage() {
  const { user, isLoggedIn, loading, isAdmin } = useAuth();
  const router = useRouter();
  const firestore = useFirestore();

  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalUsers: 0,
    totalRestaurants: 0,
    monthlySales: [] as MonthlySales[],
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [formattedCreationDate, setFormattedCreationDate] = useState<string | null>(null);
  const [pendingApplicationsCount, setPendingApplicationsCount] = useState(0);
  const [recentReviews, setRecentReviews] = useState<Review[]>([]);

  // Typewriter effect state
  const [textIndex, setTextIndex] = useState(0);
  const [displayedSubtitle, setDisplayedSubtitle] = useState('');
  const [isHeadlineFading, setIsHeadlineFading] = useState(false);
  
  const typingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cycleTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const dynamicTexts = useMemo(() => [
    {
        headline: `Welcome, ${user?.fullName || 'Admin'}!`,
        subtitle: "This is your command center. Monitor platform activity, manage users, and drive growth.",
    },
    {
        headline: "Visionary Leadership",
        subtitle: "The best way to predict the future is to create it. Let's build the future of food delivery together.",
    },
    {
        headline: "Data-Driven Decisions",
        subtitle: "Unlock powerful insights from the platform data to make informed decisions that fuel our success.",
    },
    {
        headline: "Empowering Partners",
        subtitle: "Every approval, every new restaurant, and every satisfied customer strengthens our entire ecosystem.",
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
    if (user?.createdAt) {
      setFormattedCreationDate(new Date(user.createdAt).toLocaleString());
    }
  }, [user?.createdAt]);


  useEffect(() => {
    if (!loading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/dashboard");
      } else if (!isAdmin) {
        router.replace("/");
      }
    }
  }, [user, isLoggedIn, loading, router, isAdmin]);

  useEffect(() => {
    if (isAdmin && firestore) {
      const fetchDashboardData = async () => {
        setLoadingStats(true);
        try {
          const [orders, users, restaurants, applications, reviews] = await Promise.all([
            getAllOrdersForAdmin(firestore),
            getAllUsers(firestore),
            getRestaurants(firestore),
            getPendingRestaurantApplications(firestore),
            getRecentReviews(firestore, 5),
          ]);

          const totalRevenue = orders.reduce((acc, order) => acc + (order.totalAmount || 0), 0);

          const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          // Initialize sales data for all months to 0
          const salesByMonth = monthNames.map(name => ({ name, total: 0 }));

          orders.forEach(order => {
            // Ensure orderDate is a valid Date object before processing
            if (order.orderDate && order.totalAmount) {
              const orderDate = new Date(order.orderDate);
              const monthIndex = orderDate.getMonth();
              if (monthIndex >= 0 && monthIndex < 12) {
                salesByMonth[monthIndex].total += order.totalAmount;
              }
            }
          });

          setStats({
            totalRevenue,
            totalUsers: users.length,
            totalRestaurants: restaurants.length,
            monthlySales: salesByMonth,
          });
          setPendingApplicationsCount(applications.length);
          setRecentReviews(reviews);

        } catch (error) {
          console.error("Failed to fetch dashboard data:", error);
        } finally {
          setLoadingStats(false);
        }
      };

      fetchDashboardData();
    }
  }, [isAdmin, firestore]);

  if (loading) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Admin Dashboard...</p>
      </div>
    );
  }

  if (!isLoggedIn || !isAdmin) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
        <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
        <Button onClick={() => router.push('/')} className="mt-6">Go to Homepage</Button>
      </div>
    );
  }

  return (
    <>
      <section className="bg-gradient-to-r from-secondary to-primary text-primary-foreground">
        <div className="container grid md:grid-cols-2 gap-8 items-center py-12 md:py-16">
          <div className="text-center md:text-left">
            <h1 className={`text-4xl md:text-5xl font-bold font-headline mb-4 transition-opacity duration-700 ${isHeadlineFading ? 'opacity-0' : 'opacity-100'}`}>
              {dynamicTexts[textIndex].headline}
            </h1>
            <p className="text-lg md:text-xl text-primary-foreground/80 mb-6 min-h-[56px] md:min-h-[56px]">
              {displayedSubtitle}
               <span className={`inline-block ml-1 transition-opacity duration-300 ${isTyping ? 'animate-pulse opacity-100' : 'opacity-0'}`}>|</span>
            </p>
             <blockquote className="border-l-4 border-white/50 pl-4 italic text-white/80">
              "The secret of getting ahead is getting started." - Mark Twain
            </blockquote>
          </div>
          <div className="hidden md:flex justify-center">
            <Image
              src={AdminHeroImage}
              alt="An abstract image representing data and management"
              width={400}
              height={400}
              className="object-contain rounded-lg shadow-2xl"
              priority
              data-ai-hint="admin dashboard illustration"
            />
          </div>
        </div>
      </section>

      <div className="container py-10">
        {pendingApplicationsCount > 0 && !loadingStats && (
          <Card className="mb-8 shadow-lg bg-accent/10 border-accent animate-fade-in-down">
            <CardHeader className="flex flex-row items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-4">
                 <BellRing className="h-10 w-10 text-accent animate-pulse" />
                 <div>
                    <CardTitle className="text-xl font-headline">Action Required</CardTitle>
                    <CardDescription>You have new restaurant partner applications to review.</CardDescription>
                 </div>
              </div>
               <div className="flex items-center gap-6">
                  <div className="text-right">
                      <p className="text-5xl font-bold">{pendingApplicationsCount}</p>
                      <p className="text-xs text-muted-foreground -mt-1">Pending Application(s)</p>
                  </div>
                  <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
                      <Link href="/admin/restaurants">Review Now</Link>
                  </Button>
              </div>
            </CardHeader>
          </Card>
        )}

        {loadingStats ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <div className="mb-10">
              <h2 className="text-2xl font-bold font-headline mb-4">Platform At-a-Glance</h2>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Card className="shadow-lg hover:shadow-primary/20 hover:-translate-y-1 transition-all duration-300 bg-gradient-to-br from-primary/10 to-background">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                    <DollarSign className="h-5 w-5 text-primary" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-primary">${stats.totalRevenue.toFixed(2)}</div>
                    <p className="text-xs text-muted-foreground">From all completed orders</p>
                  </CardContent>
                </Card>
                <Card className="shadow-lg hover:shadow-secondary/20 hover:-translate-y-1 transition-all duration-300 bg-gradient-to-br from-secondary/10 to-background">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                    <Users className="h-5 w-5 text-secondary" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-secondary">{stats.totalUsers}</div>
                    <p className="text-xs text-muted-foreground">All registered users</p>
                  </CardContent>
                </Card>
                <Card className="shadow-lg hover:shadow-accent/20 hover:-translate-y-1 transition-all duration-300 bg-gradient-to-br from-accent/10 to-background">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Active Restaurants</CardTitle>
                    <Store className="h-5 w-5 text-accent" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-accent">{stats.totalRestaurants}</div>
                    <p className="text-xs text-muted-foreground">Total registered partners</p>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Card className="col-span-1 lg:col-span-3 mb-10 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><LineChart className="h-6 w-6 text-primary" /> Revenue Overview</CardTitle>
                <CardDescription>Total revenue generated per month this year.</CardDescription>
              </CardHeader>
              <CardContent className="pl-2">
                <ChartContainer config={{}} className="h-[250px] w-full">
                  <ResponsiveContainer>
                    <BarChart data={stats.monthlySales}>
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                      <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="dot" />}
                      />
                      <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </>
        )}

        <div>
          <h2 className="text-2xl font-bold font-headline mb-4">Core Management</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link href="/admin/users" className="block group">
              <Card className="shadow-lg hover:shadow-xl hover:border-primary transition-all duration-300 h-full">
                <CardHeader>
                  <CardTitle className="text-xl font-headline flex items-center gap-2">
                    <Users className="h-6 w-6 text-primary" /> User Management
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">View, edit, and manage user accounts and roles.</p>
                </CardContent>
              </Card>
            </Link>
            <Link href="/admin/restaurants" className="block group">
              <Card className="shadow-lg hover:shadow-xl hover:border-primary transition-all duration-300 h-full">
                <CardHeader>
                  <CardTitle className="text-xl font-headline flex items-center gap-2">
                    <Store className="h-6 w-6 text-primary" /> Restaurant Management
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">Add, edit, or remove restaurants and their menus.</p>
                </CardContent>
              </Card>
            </Link>
            <Link href="/admin/orders" className="block group">
              <Card className="shadow-lg hover:shadow-xl hover:border-primary transition-all duration-300 h-full">
                <CardHeader>
                  <CardTitle className="text-xl font-headline flex items-center gap-2">
                    <ClipboardList className="h-6 w-6 text-primary" /> Order Management
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">Monitor, manage, and assign delivery agents to orders.</p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
        
        <Separator className="my-10" />

        <div className="mb-10">
          <h2 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2"><MessageSquare className="h-6 w-6 text-primary" /> Recent Customer Reviews</h2>
          {loadingStats ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : recentReviews.length > 0 ? (
            <motion.div 
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              <AnimatePresence>
                {recentReviews.map(review => (
                  <motion.div key={review.id} variants={itemVariants}>
                    <Card className="shadow-lg hover:shadow-xl hover:-translate-y-2 transition-all duration-300 flex flex-col h-full bg-background">
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-base">{review.userName}</CardTitle>
                            <CardDescription>{formatDistanceToNow(new Date(review.createdAt))} ago</CardDescription>
                          </div>
                           <StarRatingDisplay rating={review.restaurantRating} />
                        </div>
                      </CardHeader>
                      <CardContent className="flex-grow">
                        <p className="italic text-muted-foreground line-clamp-3">"{review.reviewText || 'No comment provided.'}"</p>
                      </CardContent>
                      <CardFooter className="text-xs text-muted-foreground pt-0">
                         <p>For Order: <Link href={`/orders/${review.orderId}`} className="text-primary hover:underline font-medium">{review.orderId.substring(0,8)}...</Link></p>
                      </CardFooter>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
             <p className="text-muted-foreground text-center py-4">No recent reviews found.</p>
          )}
        </div>
        
        <Separator className="my-10" />
        
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg font-headline flex items-center gap-2"><UserCog className="h-6 w-6 text-primary" /> Admin Account Details</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {user && (
              <div className="space-y-1 text-sm">
                <p><strong>Readable ID:</strong> {user.customId || 'N/A'}</p>
                <p><strong>Auth UID:</strong> {user.uid}</p>
                <p><strong>Email:</strong> {user.email}</p>
                <p><strong>Full Name:</strong> {user.fullName || 'Not set'}</p>
                <p><strong>Phone:</strong> {user.phone || 'Not set'}</p>
                <p><strong>Role:</strong> <span className="font-semibold text-green-600 capitalize">{user.role}</span></p>
                <p><strong>Profile Created:</strong> {formattedCreationDate || 'Loading...'}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
