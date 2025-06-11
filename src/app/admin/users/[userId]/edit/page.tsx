
"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { getUserDocument, updateUser } from "@/data/db";
import type { User } from "@/types";
import { Loader2, ShieldAlert, UserCog, Save, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";

const editUserSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters.").max(100),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format (e.g., +1234567890).").or(z.literal("")),
  isAdmin: z.boolean(),
});

type EditUserFormValues = z.infer<typeof editUserSchema>;

export default function EditUserPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const userId = params.userId as string;

  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      isAdmin: false,
    },
  });

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace(`/login?redirect=/admin/users/${userId}/edit`);
      } else if (adminUser && !adminUser.isAdmin) {
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router, userId]);

  useEffect(() => {
    if (adminUser?.isAdmin && userId) {
      const fetchUser = async () => {
        setLoadingUser(true);
        try {
          const fetchedUser = await getUserDocument(userId);
          if (fetchedUser) {
            setTargetUser(fetchedUser);
            form.reset({
              fullName: fetchedUser.fullName || "",
              phone: fetchedUser.phone || "",
              isAdmin: fetchedUser.isAdmin || false,
            });
          } else {
            toast({ title: "User not found", variant: "destructive" });
            router.push("/admin/users");
          }
        } catch (error) {
          console.error("Failed to fetch user:", error);
          toast({ title: "Failed to load user data", description: String(error), variant: "destructive" });
        } finally {
          setLoadingUser(false);
        }
      };
      fetchUser();
    }
  }, [adminUser, userId, form, router, toast]);

  const onSubmit = async (data: EditUserFormValues) => {
    if (!targetUser) return;
    setIsSubmitting(true);
    try {
      await updateUser(targetUser.uid, {
        fullName: data.fullName,
        phone: data.phone,
        isAdmin: data.isAdmin,
      });
      toast({ title: "User Updated Successfully!", description: `${data.fullName}'s profile has been updated.` });
      router.push("/admin/users");
    } catch (error) {
      console.error("Failed to update user:", error);
      toast({ title: "Update Failed", description: String(error), variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || loadingUser) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading User Data...</p>
      </div>
    );
  }

  if (!isLoggedIn || !adminUser?.isAdmin) {
    // This state should be brief due to the redirect effect, but good as a fallback.
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
      </div>
    );
  }

  if (!targetUser && !loadingUser) {
     return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <UserCog className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-3xl font-bold font-headline">User Not Found</h1>
        <p className="text-muted-foreground mt-2">The user you are trying to edit does not exist.</p>
        <Button onClick={() => router.push('/admin/users')} className="mt-6" variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to User List
        </Button>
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
            <UserCog className="h-7 w-7 text-primary" /> Edit User Profile
          </CardTitle>
          <CardDescription>Modify the details for {targetUser?.email}.</CardDescription>
        </CardHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="email">Email (Read-only)</Label>
              <Input id="email" value={targetUser?.email || ""} readOnly disabled className="mt-1 bg-muted/50"/>
            </div>
            
            <Controller
              name="fullName"
              control={form.control}
              render={({ field, fieldState }) => (
                <div>
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input id="fullName" {...field} placeholder="John Doe" className="mt-1" />
                  {fieldState.error && <p className="text-sm text-destructive mt-1">{fieldState.error.message}</p>}
                </div>
              )}
            />
            <Controller
              name="phone"
              control={form.control}
              render={({ field, fieldState }) => (
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" {...field} placeholder="+1234567890" type="tel" className="mt-1" />
                  {fieldState.error && <p className="text-sm text-destructive mt-1">{fieldState.error.message}</p>}
                </div>
              )}
            />
            <Controller
              name="isAdmin"
              control={form.control}
              render={({ field }) => (
                <div className="flex items-center space-x-2 pt-2">
                  <Switch
                    id="isAdmin"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={targetUser?.uid === adminUser?.uid} // Prevent admin from accidentally un-admining themselves
                  />
                  <Label htmlFor="isAdmin" className="cursor-pointer">
                    Administrator Status
                  </Label>
                   {targetUser?.uid === adminUser?.uid && (
                     <p className="text-xs text-muted-foreground ml-auto">(Cannot change your own admin status)</p>
                   )}
                </div>
              )}
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Changes
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
