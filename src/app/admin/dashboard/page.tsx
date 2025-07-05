
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2, ShieldAlert, LayoutDashboard, Users, Store, ClipboardList, UserCog } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";

export default function AdminDashboardPage() {
  const { user, isLoggedIn, loading, isAdmin } = useAuth(); // use isAdmin from context
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/dashboard");
      } else if (!isAdmin) { // check derived isAdmin
        router.replace("/"); 
      }
    }
  }, [user, isLoggedIn, loading, router, isAdmin]);

  if (loading) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Admin Dashboard...</p>
      </div>
    );
  }

  if (!isLoggedIn || !isAdmin) { // check derived isAdmin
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* User Management Card */}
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

        {/* Restaurant Management Card */}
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

        {/* Order Overview Card */}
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
              <p><strong>Profile Created:</strong> {user.createdAt ? new Date(user.createdAt).toLocaleString() : 'Not set'}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
