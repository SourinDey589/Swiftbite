
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import type { Address, User } from "@/types";
import { addUserAddress, getUserAddresses, updateUser, topUpUserWallet } from "@/data/db";

import { Loader2, ShieldAlert, User as UserIcon, Mail, Phone, Calendar, Save, Home, PlusCircle, Trash2, Edit, Wallet, ImageIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
  DialogFooter
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useFirestore } from "@/firebase";


const profileSchema = z.object({
  fullName: z.string().min(2, "Name is too short"),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number"),
  photoURL: z.string().url("Please enter a valid URL.").or(z.literal("")).optional(),
});
type ProfileFormValues = z.infer<typeof profileSchema>;


const addressSchema = z.object({
    label: z.string().min(1, "Please select a label for the address."),
    recipientName: z.string().min(2, "Name is too short"),
    recipientPhone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number"),
    address: z.string().min(5, "Address is too short"),
    city: z.string().min(2, "City is too short"),
    postalCode: z.string().regex(/^\d{5,6}$/, "Invalid postal code."),
});
type AddressFormValues = z.infer<typeof addressSchema>;

const topUpSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than zero.").min(5, "Minimum top-up is $5."),
});
type TopUpFormValues = z.infer<typeof topUpSchema>;


export default function ProfilePage() {
  const { user, loading, isLoggedIn, refreshUser } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [isSubmittingProfile, setIsSubmittingProfile] = useState(false);
  const [isSubmittingAddress, setIsSubmittingAddress] = useState(false);
  const [isAddressDialogOpen, setIsAddressDialogOpen] = useState(false);
  const [isTopUpDialogOpen, setIsTopUpDialogOpen] = useState(false);
  const [isToppingUp, setIsToppingUp] = useState(false);


  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      phone: user?.phone || "",
      photoURL: user?.photoURL || "",
    },
  });

  const addressForm = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: "Home",
      recipientName: "",
      recipientPhone: "",
      address: "",
      city: "",
      postalCode: "",
    },
  });
  
  const topUpForm = useForm<TopUpFormValues>({
    resolver: zodResolver(topUpSchema),
    defaultValues: { amount: 20 },
  });


  useEffect(() => {
    if (!loading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/profile");
      }
      if(user) {
        profileForm.reset({
          fullName: user.fullName || "",
          phone: user.phone || "",
          photoURL: user.photoURL || "",
        });
      }
    }
  }, [loading, isLoggedIn, router, user, profileForm]);

  useEffect(() => {
    if (user && firestore) {
      setLoadingAddresses(true);
      getUserAddresses(firestore, user.uid)
        .then(setAddresses)
        .catch(err => {
          console.error(err);
          toast({ title: "Failed to load addresses", variant: "destructive"});
        })
        .finally(() => setLoadingAddresses(false));
    }
  }, [user, toast, firestore]);

  const onProfileSubmit = async (values: ProfileFormValues) => {
    if (!user) return;
    setIsSubmittingProfile(true);
    try {
      await updateUser(firestore, user.uid, values);
      await refreshUser(); // Refresh the user context
      toast({ title: "Profile Updated!", description: "Your details have been saved." });
    } catch (error: any) {
      toast({ title: "Update Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingProfile(false);
    }
  };
  
  const onAddressSubmit = async (values: AddressFormValues) => {
      if (!user) return;
      setIsSubmittingAddress(true);
      try {
          const newAddress = await addUserAddress(firestore, user.uid, values);
          setAddresses(prev => [newAddress, ...prev]);
          toast({ title: "Address Saved!", description: `The address "${values.label}" has been added.`});
          setIsAddressDialogOpen(false);
          addressForm.reset();
      } catch (error: any) {
          toast({ title: "Failed to Save Address", description: error.message, variant: "destructive" });
      } finally {
          setIsSubmittingAddress(false);
      }
  }

  const onTopUpSubmit = async (values: TopUpFormValues) => {
    if (!user) return;
    setIsToppingUp(true);
    try {
        // Simulate payment gateway delay
        await new Promise(resolve => setTimeout(resolve, 1500));
        await topUpUserWallet(firestore, user.uid, values.amount);
        await refreshUser(); // Refresh user context to get new balance
        toast({ title: "Success!", description: `$${values.amount.toFixed(2)} has been added to your wallet.` });
        setIsTopUpDialogOpen(false);
    } catch (error: any) {
        toast({ title: "Top-Up Failed", description: error.message, variant: "destructive" });
    } finally {
        setIsToppingUp(false);
    }
  };


  if (loading) {
    return <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]"> <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" /> </div>;
  }

  if (!isLoggedIn || !user) {
    return <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] text-center"> <ShieldAlert className="h-16 w-16 text-destructive mb-4" /> <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1> </div>;
  }

  return (
    <div className="container py-8 space-y-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">My Profile</h1>
        <p className="text-lg text-muted-foreground mt-2">Manage your personal details and saved addresses.</p>
      </header>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-8">
             <Card className="relative grid h-[25rem] w-full max-w-[28rem] items-end justify-center overflow-hidden text-center shadow-lg">
                <CardHeader
                    className="absolute inset-0 m-0 h-full w-full rounded-none">
                    <Image
                        src={user.photoURL || "https://images.pexels.com/photos/1704488/pexels-photo-1704488.jpeg"}
                        alt={user.fullName || "User profile image"}
                        layout="fill"
                        objectFit="cover"
                    />
                    <div className="to-bg-black-10 absolute inset-0 h-full w-full bg-gradient-to-t from-black/80 via-black/50" />
                </CardHeader>
                <CardContent className="relative py-8 px-6 md:px-8 text-white">
                    <h2 className="mb-2 text-2xl font-medium leading-[1.5] font-headline">{user.fullName || 'User'}</h2>
                    <p className="text-gray-300 font-medium mb-4">{user.email}</p>
                    
                    <div className="flex flex-col items-center gap-2 text-sm text-gray-300">
                        <Badge variant="secondary" className="capitalize bg-white/20 text-white border-0">{user.role}</Badge>
                         <div className="flex items-center gap-2">
                           <Calendar className="h-4 w-4" />
                           <span>Member since {user.createdAt ? format(new Date(user.createdAt), "MMMM yyyy") : 'N/A'}</span>
                         </div>
                    </div>
                </CardContent>
            </Card>
            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="text-xl font-headline flex items-center gap-2"><Wallet className="h-5 w-5 text-primary"/> SwiftBites Balance</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-3xl font-bold text-primary">${(user.walletBalance ?? 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Available for your orders.</p>
                </CardContent>
                <CardFooter>
                    <Dialog open={isTopUpDialogOpen} onOpenChange={setIsTopUpDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="w-full">Top Up Balance</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Top Up Your Wallet</DialogTitle>
                          <DialogDescription>Enter the amount you'd like to add to your SwiftBites balance.</DialogDescription>
                        </DialogHeader>
                        <Form {...topUpForm}>
                           <form onSubmit={topUpForm.handleSubmit(onTopUpSubmit)} className="space-y-4">
                                <FormField
                                    control={topUpForm.control}
                                    name="amount"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Amount (USD)</FormLabel>
                                            <FormControl>
                                                <div className="relative">
                                                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                                                  <Input type="number" step="1" min="5" className="pl-6" {...field} />
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <DialogFooter>
                                    <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                                    <Button type="submit" disabled={isToppingUp}>
                                      {isToppingUp ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                      Add to Balance
                                    </Button>
                                </DialogFooter>
                           </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                </CardFooter>
            </Card>
        </div>

        <div className="md:col-span-2 space-y-8">
            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="text-xl font-headline">Edit Profile</CardTitle>
                    <CardDescription>Update your name, phone number, and profile picture.</CardDescription>
                </CardHeader>
                <Form {...profileForm}>
                    <form onSubmit={profileForm.handleSubmit(onProfileSubmit)}>
                        <CardContent className="space-y-4">
                             <FormField control={profileForm.control} name="fullName" render={({ field }) => ( <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem> )} />
                             <FormField control={profileForm.control} name="phone" render={({ field }) => ( <FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem> )} />
                             <FormField control={profileForm.control} name="photoURL" render={({ field }) => ( <FormItem><FormLabel className="flex items-center gap-2"><ImageIcon className="h-4 w-4"/>Profile Picture URL</FormLabel><FormControl><Input placeholder="https://example.com/your-photo.jpg" {...field} /></FormControl><FormMessage /></FormItem> )} />
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" disabled={isSubmittingProfile}>
                                {isSubmittingProfile ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}
                                Save Changes
                            </Button>
                        </CardFooter>
                    </form>
                </Form>
            </Card>

            <Card className="shadow-lg">
                <CardHeader className="flex flex-row justify-between items-center">
                    <div>
                        <CardTitle className="text-xl font-headline">Address Book</CardTitle>
                        <CardDescription>Manage your saved delivery addresses.</CardDescription>
                    </div>
                    <Dialog open={isAddressDialogOpen} onOpenChange={setIsAddressDialogOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline"><PlusCircle className="mr-2 h-4 w-4"/> Add New</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Add a New Address</DialogTitle>
                                <DialogDescription>Save an address for faster checkout in the future.</DialogDescription>
                            </DialogHeader>
                            <Form {...addressForm}>
                                <form onSubmit={addressForm.handleSubmit(onAddressSubmit)} className="space-y-4">
                                    <FormField
                                      control={addressForm.control}
                                      name="label"
                                      render={({ field }) => (
                                        <FormItem className="space-y-3">
                                          <FormLabel>Address Label</FormLabel>
                                          <FormControl>
                                            <RadioGroup
                                              onValueChange={field.onChange}
                                              defaultValue={field.value}
                                              className="flex flex-row gap-4"
                                            >
                                              <FormItem className="flex items-center space-x-2">
                                                <FormControl><RadioGroupItem value="Home" /></FormControl>
                                                <FormLabel className="font-normal">Home</FormLabel>
                                              </FormItem>
                                              <FormItem className="flex items-center space-x-2">
                                                <FormControl><RadioGroupItem value="Office" /></FormControl>
                                                <FormLabel className="font-normal">Office</FormLabel>
                                              </FormItem>
                                              <FormItem className="flex items-center space-x-2">
                                                <FormControl><RadioGroupItem value="Other" /></FormControl>
                                                <FormLabel className="font-normal">Other</FormLabel>
                                              </FormItem>
                                            </RadioGroup>
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                    <FormField control={addressForm.control} name="recipientName" render={({ field }) => ( <FormItem><FormLabel>Recipient's Name</FormLabel><FormControl><Input placeholder="John Doe" {...field} /></FormControl><FormMessage /></FormItem> )} />
                                    <FormField control={addressForm.control} name="recipientPhone" render={({ field }) => ( <FormItem><FormLabel>Recipient's Phone</FormLabel><FormControl><Input placeholder="+1234567890" {...field} /></FormControl><FormMessage /></FormItem> )} />
                                    <FormField control={addressForm.control} name="address" render={({ field }) => ( <FormItem><FormLabel>Street Address</FormLabel><FormControl><Input placeholder="123 Foodie Lane" {...field} /></FormControl><FormMessage /></FormItem> )} />
                                    <div className="grid grid-cols-2 gap-4">
                                      <FormField control={addressForm.control} name="city" render={({ field }) => ( <FormItem><FormLabel>City</FormLabel><FormControl><Input placeholder="Flavor Town" {...field} /></FormControl><FormMessage /></FormItem> )} />
                                      <FormField control={addressForm.control} name="postalCode" render={({ field }) => ( <FormItem><FormLabel>Postal Code</FormLabel><FormControl><Input placeholder="12345" {...field} /></FormControl><FormMessage /></FormItem> )} />
                                    </div>
                                    <DialogFooter>
                                        <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                                        <Button type="submit" disabled={isSubmittingAddress}>
                                            {isSubmittingAddress ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}
                                            Save Address
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </Form>
                        </DialogContent>
                    </Dialog>
                </CardHeader>
                <CardContent>
                    {loadingAddresses ? (
                        <div className="flex justify-center"><Loader2 className="h-6 w-6 animate-spin"/></div>
                    ) : addresses.length > 0 ? (
                        <div className="space-y-4">
                            {addresses.map(addr => (
                                <div key={addr.id} className="p-3 border rounded-md flex justify-between items-start">
                                    <div>
                                        <p className="font-semibold flex items-center gap-2"><Home className="h-4 w-4 text-primary"/> {addr.label}</p>
                                        <div className="text-sm text-muted-foreground pl-6">
                                            <p>{addr.recipientName}</p>
                                            <p>{`${addr.address}, ${addr.city}, ${addr.postalCode}`}</p>
                                            <p>{addr.recipientPhone}</p>
                                        </div>
                                    </div>
                                    <div className="space-x-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8" disabled><Edit className="h-4 w-4"/></Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" disabled><Trash2 className="h-4 w-4"/></Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center">You have no saved addresses.</p>
                    )}
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
