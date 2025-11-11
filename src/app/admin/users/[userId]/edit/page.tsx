
"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { getUserDocument, updateUser, processAgentPayout } from "@/data/db";
import type { User, UserRole } from "@/types";
import { userRolesList } from "@/types";
import { Loader2, ShieldAlert, UserCog, Save, ArrowLeft, DollarSign, ListChecks, Landmark, CalendarClock, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useFirestore } from "@/firebase";


const editUserSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters.").max(100),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format (e.g., +1234567890).").or(z.literal("")),
  role: z.enum(userRolesList as [UserRole, ...UserRole[]], {
    required_error: "Role is required.",
  }),
  photoURL: z.string().url("Please enter a valid URL.").or(z.literal("")).optional(),
});

type EditUserFormValues = z.infer<typeof editUserSchema>;

export default function EditUserPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const userId = params.userId as string;
  const firestore = useFirestore();

  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingPayout, setIsProcessingPayout] = useState(false);

  const form = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      role: "customer",
      photoURL: "",
    },
  });

  const fetchUser = useCallback(async () => {
    if (!firestore) return;
    setLoadingUser(true);
    try {
      const fetchedUser = await getUserDocument(firestore, userId);
      if (fetchedUser) {
        setTargetUser(fetchedUser);
        form.reset({
          fullName: fetchedUser.fullName || "",
          phone: fetchedUser.phone || "",
          role: fetchedUser.role || "customer",
          photoURL: fetchedUser.photoURL || "",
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
  }, [firestore, userId, form, toast, router]);

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace(`/login?redirect=/admin/users/${userId}/edit`);
      } else if (!isAdmin) {
        router.replace("/");
      }
    }
  }, [adminUser, isLoggedIn, authLoading, router, userId, isAdmin]);

  useEffect(() => {
    if (isAdmin && userId) {
      fetchUser();
    }
  }, [isAdmin, userId, fetchUser]);

  const onSubmit = async (data: EditUserFormValues) => {
    if (!targetUser || !firestore) return;

    if (targetUser.uid === adminUser?.uid && data.role !== 'admin') {
      toast({
        title: "Action Restricted",
        description: "Administrators cannot change their own role away from 'admin'.",
        variant: "destructive",
      });
      form.setValue('role', 'admin');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateUser(firestore, targetUser.uid, {
        fullName: data.fullName,
        phone: data.phone,
        role: data.role,
        photoURL: data.photoURL,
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
  
  const handleProcessPayout = async () => {
    if (!targetUser || targetUser.role !== 'agent' || !firestore) return;
    setIsProcessingPayout(true);
    try {
      await processAgentPayout(firestore, targetUser.uid);
      toast({
        title: "Payout Processed!",
        description: `Pending payout for ${targetUser.fullName} has been cleared.`
      });
      // Refresh user data to show updated payout info
      await fetchUser();
    } catch (error) {
       console.error("Failed to process payout:", error);
       toast({ title: "Payout Failed", description: String(error), variant: "destructive" });
    } finally {
      setIsProcessingPayout(false);
    }
  };

  const getInitials = (name: string | undefined | null) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`;
    }
    return name[0];
  };

  if (authLoading || loadingUser) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading User Data...</p>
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

      <div className="grid md:grid-cols-3 gap-8">
        <Card className="shadow-xl md:col-span-2">
          <CardHeader>
            <CardTitle className="text-2xl font-headline flex items-center gap-2">
              <UserCog className="h-7 w-7 text-primary" /> Edit User Profile
            </CardTitle>
            <CardDescription>Modify the details for {targetUser?.email}.</CardDescription>
          </CardHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardContent className="space-y-6">
                 <div>
                  <Label htmlFor="customId">Custom ID (Read-only)</Label>
                  <Input id="customId" value={targetUser?.customId || "N/A"} readOnly disabled className="mt-1 bg-muted/50 font-mono text-sm"/>
                </div>
                <div>
                  <Label htmlFor="email">Email (Read-only)</Label>
                  <Input id="email" value={targetUser?.email || ""} readOnly disabled className="mt-1 bg-muted/50"/>
                </div>
                
                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input placeholder="+1234567890" type="tel" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="photoURL"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2"><ImageIcon className="h-4 w-4"/>Profile Picture URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com/photo.jpg" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Role</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={targetUser?.uid === adminUser?.uid && field.value === 'admin'}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select user role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {userRolesList.map((role) => (
                            <SelectItem key={role} value={role} className="capitalize">
                              {role}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {targetUser?.uid === adminUser?.uid && field.value === 'admin' && (
                         <p className="text-xs text-muted-foreground mt-1">(Cannot change your own admin role)</p>
                       )}
                      <FormMessage />
                    </FormItem>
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
          </Form>
        </Card>
        
        <div className="space-y-8">
            <Card className="shadow-xl">
                <CardHeader className="items-center">
                    <Avatar className="h-24 w-24 mb-4 border-2 border-primary">
                        <AvatarImage src={form.watch('photoURL') || targetUser?.photoURL || undefined} alt={targetUser?.fullName || 'User'}/>
                        <AvatarFallback className="text-3xl">{getInitials(targetUser?.fullName)}</AvatarFallback>
                    </Avatar>
                    <CardTitle className="text-xl font-headline text-center">{targetUser?.fullName}</CardTitle>
                    <CardDescription>{targetUser?.email}</CardDescription>
                </CardHeader>
            </Card>

            {targetUser?.role === 'agent' && (
            <Card className="shadow-xl h-fit">
                <CardHeader>
                <CardTitle className="text-2xl font-headline flex items-center gap-2">
                    <DollarSign className="h-7 w-7 text-green-500" /> Agent Earnings
                </CardTitle>
                <CardDescription>Review and manage this agent's earnings and payouts.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                    <div className="flex items-center gap-2">
                        <ListChecks className="h-5 w-5 text-muted-foreground" />
                        <span className="font-medium">Total Deliveries</span>
                    </div>
                    <span className="font-bold text-lg">{targetUser.deliveriesCompleted ?? 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                    <div className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-muted-foreground" />
                        <span className="font-medium">Total Earnings</span>
                    </div>
                    <span className="font-bold text-lg">${(targetUser.totalEarnings ?? 0).toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-green-500/10 rounded-md border border-green-500/20">
                    <div className="flex items-center gap-2">
                        <Landmark className="h-5 w-5 text-green-600" />
                        <span className="font-medium text-green-700">Pending Payout</span>
                    </div>
                    <span className="font-bold text-lg text-green-700">${(targetUser.pendingPayout ?? 0).toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2">
                    <CalendarClock className="h-4 w-4" />
                    <span>Last Payout: {targetUser.lastPayoutDate ? format(new Date(targetUser.lastPayoutDate), "PPpp") : 'Never'}</span>
                </div>
                </CardContent>
                <CardFooter>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                    <Button className="w-full" disabled={isProcessingPayout || (targetUser.pendingPayout ?? 0) === 0}>
                        {isProcessingPayout ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Process Payout
                    </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Process Payout Confirmation</AlertDialogTitle>
                        <AlertDialogDescription>
                        Are you sure you want to process a payout of <strong>${(targetUser.pendingPayout ?? 0).toFixed(2)}</strong> for {targetUser.fullName}?
                        This will reset their pending balance to zero. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleProcessPayout}>
                        Yes, Process Payout
                        </AlertDialogAction>
                    </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
                </CardFooter>
            </Card>
            )}
        </div>
      </div>
    </div>
  );
}
