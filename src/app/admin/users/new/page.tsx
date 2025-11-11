
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { createNewAuthUserAndFirestoreDoc } from "@/data/db";
import { AddUserForm, type AddUserFormValues } from "@/components/admin/add-user-form";
import { Loader2, ShieldAlert, ArrowLeft, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFirestore } from "@/firebase";

export default function NewUserPage() {
  const { user: adminUser, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auth check effect
  useEffect(() => {
    if (!authLoading && !isAdmin) {
      toast({ title: "Access Denied", description: "You must be an admin to view this page.", variant: "destructive" });
      router.replace("/admin/dashboard");
    }
  }, [authLoading, isAdmin, router, toast]);

  const handleSubmit = async (data: AddUserFormValues) => {
    setIsSubmitting(true);
    if (!firestore || !adminUser) {
      toast({ title: "Error", description: "Authentication details not available.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }
    try {
      await createNewAuthUserAndFirestoreDoc(firestore, adminUser, data);
      toast({
        title: "User Created!",
        description: `Account for ${data.email} has been successfully created.`,
        variant: "default",
      });
      router.push("/admin/users");
    } catch (error: any) {
      console.error("[NewUserPage] Failed to create user:", error);
      toast({
        title: "Failed to Create User",
        description: error.message || "An unexpected error occurred. The email might already be in use.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <Button variant="outline" onClick={() => router.push('/admin/users')} className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to User List
      </Button>
      <Card className="max-w-2xl mx-auto shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-headline flex items-center gap-2">
            <UserPlus className="h-7 w-7 text-primary" /> Add New User
          </CardTitle>
          <CardDescription>Create a new user account and assign a role.</CardDescription>
        </CardHeader>
        <CardContent>
          <AddUserForm 
            onSubmit={handleSubmit} 
            isSubmitting={isSubmitting} 
          />
        </CardContent>
      </Card>
    </div>
  );
}
