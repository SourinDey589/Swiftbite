
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { Loader2, ShieldAlert, LayoutDashboard, Users, Store, ClipboardList, UserCog, DollarSign, LineChart, BellRing } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getAllOrdersForAdmin, getAllUsers, getRestaurants, getPendingRestaurantApplications } from "@/data/db";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

interface MonthlySales {
  name: string;
  total: number;
}

export default function AdminDashboardPage() {
  const { user, isLoggedIn, loading, isAdmin } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalUsers: 0,
    totalRestaurants: 0,
    monthlySales: [] as MonthlySales[],
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [formattedCreationDate, setFormattedCreationDate] = useState<string | null>(null);
  const [pendingApplicationsCount, setPendingApplicationsCount] = useState(0);

  useEffect(() => {
    // This will only run on the client, after hydration, preventing a mismatch.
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
    if (isAdmin) {
      const fetchDashboardData = async () => {
        setLoadingStats(true);
        try {
          const [orders, users, restaurants, applications] = await Promise.all([
            getAllOrdersForAdmin(),
            getAllUsers(),
            getRestaurants(),
            getPendingRestaurantApplications(),
          ]);

          const totalRevenue = orders.reduce((acc, order) => acc + order.totalAmount, 0);

          const salesByMonth: { [key: number]: { name: string; total: number } } = {};
          const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          
          orders.forEach(order => {
            const monthIndex = new Date(order.orderDate).getMonth();
            const monthName = monthNames[monthIndex];
            if (!salesByMonth[monthIndex]) {
              salesByMonth[monthIndex] = { name: monthName, total: 0 };
            }
            salesByMonth[monthIndex].total += order.totalAmount;
          });
          
          const sortedMonthlySales = Object.values(salesByMonth).sort((a,b) => monthNames.indexOf(a.name) - monthNames.indexOf(b.name));

          setStats({
            totalRevenue,
            totalUsers: users.length,
            totalRestaurants: restaurants.length,
            monthlySales: sortedMonthlySales,
          });
          setPendingApplicationsCount(applications.length);

        } catch (error) {
          console.error("Failed to fetch dashboard data:", error);
          // You could add a toast here for the user
        } finally {
          setLoadingStats(false);
        }
      };

      fetchDashboardData();
    }
  }, [isAdmin]);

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
    <div className="container py-8">
      <header className="mb-10 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary flex items-center justify-center gap-3">
          <LayoutDashboard className="h-10 w-10" /> Admin Dashboard
        </h1>
        <p className="text-lg text-muted-foreground mt-2">Welcome, {user?.fullName || user?.email}!</p>
      </header>
      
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
          {/* Stats Cards Section */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
            <Card className="shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${stats.totalRevenue.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">From all completed orders</p>
              </CardContent>
            </Card>
            <Card className="shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalUsers}</div>
                <p className="text-xs text-muted-foreground">All registered users</p>
              </CardContent>
            </Card>
            <Card className="shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Restaurants</CardTitle>
                <Store className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalRestaurants}</div>
                <p className="text-xs text-muted-foreground">Total registered restaurants</p>
              </CardContent>
            </Card>
          </div>

          {/* Revenue Chart Section */}
          <Card className="col-span-1 lg:col-span-3 mb-8 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><LineChart className="h-6 w-6" /> Revenue Overview</CardTitle>
              <CardDescription>Total revenue generated per month this year.</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <ChartContainer config={{}} className="h-[250px] w-full">
                <ResponsiveContainer>
                  <BarChart data={stats.monthlySales}>
                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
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


      <Separator className="my-8" />

      {/* Management Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <Card className="shadow-lg hover:shadow-xl transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-medium font-headline">User Management</CardTitle>
            <Users className="h-6 w-6 text-primary" />
          </CardHeader>
          <CardContent>
            <CardDescription className="text-xs text-muted-foreground mb-3">
              View, edit, and manage user accounts and roles.
            </CardDescription>
            <p className="text-sm">Browse user list, search, and perform actions like change role or suspend user.</p>
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <Link href="/admin/users">Manage Users</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-lg hover:shadow-xl transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-medium font-headline">Restaurant Management</CardTitle>
            <Store className="h-6 w-6 text-primary" />
          </CardHeader>
          <CardContent>
            <CardDescription className="text-xs text-muted-foreground mb-3">
              Add, edit, or remove restaurants and their menus.
            </CardDescription>
            <p className="text-sm">Manage restaurant details, menus, and operational settings.</p>
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <Link href="/admin/restaurants">Manage Restaurants</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-lg hover:shadow-xl transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-medium font-headline">Order Management</CardTitle>
            <ClipboardList className="h-6 w-6 text-primary" />
          </CardHeader>
          <CardContent>
            <CardDescription className="text-xs text-muted-foreground mb-3">
              Monitor, manage, and assign delivery agents to orders.
            </CardDescription>
            <p className="text-sm">View all orders, filter by status, assign agents, and update order progress.</p>
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <Link href="/admin/orders">Manage Orders</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Separator className="my-8" />
      
      <Card className="shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-lg font-medium font-headline">Admin Account Details</CardTitle>
           <UserCog className="h-6 w-6 text-primary" />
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
  );
}
