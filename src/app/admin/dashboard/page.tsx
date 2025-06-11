"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2, ShieldAlert, LayoutDashboard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AdminDashboardPage() {
  const { user, isLoggedIn, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/dashboard");
      } else if (user && !user.isAdmin) { // Check user explicitly
        router.replace("/"); 
      }
    }
  }, [user, isLoggedIn, loading, router]);

  if (loading) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Admin Dashboard...</p>
      </div>
    );
  }

  if (!isLoggedIn || !user?.isAdmin) {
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
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary flex items-center justify-center gap-3">
            <LayoutDashboard className="h-10 w-10" /> Admin Dashboard
        </h1>
        <p className="text-lg text-muted-foreground mt-2">Welcome, {user.fullName || user.email}!</p>
      </header>
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl font-headline">Overview</CardTitle>
          <CardDescription>Manage your application from here.</CardDescription>
        </CardHeader>
        <CardContent>
          <p>This is the main content area for the admin dashboard.</p>
          <p className="mt-4">You can add sections for user management, restaurant management, order overview, etc.</p>
          
          <div className="mt-6 p-4 border rounded-md bg-secondary/30">
            <h3 className="font-semibold text-lg mb-2">Admin Details:</h3>
            <p><strong>User ID:</strong> {user.uid}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Full Name:</strong> {user.fullName || 'Not set'}</p>
            <p><strong>Phone:</strong> {user.phone || 'Not set'}</p>
            <p><strong>Admin Status:</strong> {user.isAdmin ? 'Administrator' : 'User (Error - should be admin)'}</p>
            <p><strong>Profile Created:</strong> {user.createdAt ? new Date(user.createdAt).toLocaleString() : 'Not set'}</p>
          </div>
        </CardContent>
      </Card>
      {/* Add more cards or components for different admin functionalities */}
    </div>
  );
}
