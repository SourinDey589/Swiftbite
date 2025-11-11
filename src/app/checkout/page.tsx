
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Loader2, ArrowRight, Home, PlusCircle } from "lucide-react";
import { getUserAddresses } from "@/data/db";
import type { Address } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useFirestore } from "@/firebase";


const deliverySchema = z.object({
  recipientName: z.string().min(2, "Name is too short"),
  recipientPhone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number"),
  address: z.string().min(5, "Address is too short"),
  city: z.string().min(2, "City is too short"),
  postalCode: z.string().regex(/^\d{5,6}$/, "Invalid postal code."),
  specialInstructions: z.string().optional(),
});

export type DeliveryFormValues = z.infer<typeof deliverySchema>;

export default function CheckoutPage() {
  const { totalItems } = useCart();
  const { user, isLoggedIn } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();
  const [loading, setLoading] = useState(false);
  const [deliveryFor, setDeliveryFor] = useState<'self' | 'other'>('self');

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState<string | 'new'>('new');


  useEffect(() => {
    if (!isLoggedIn) {
      toast({ title: "Please log in", description: "You need to be logged in to checkout.", variant: "destructive" });
      router.push("/login?redirect=/checkout");
    } else if (totalItems === 0) {
      toast({ title: "Your cart is empty", description: "Add some items to your cart before checking out.", variant: "destructive" });
      router.push("/restaurants");
    }
  }, [isLoggedIn, totalItems, router, toast]);
  
  useEffect(() => {
    if (user && firestore) {
        setLoadingAddresses(true);
        getUserAddresses(firestore, user.uid)
            .then(addresses => {
                setSavedAddresses(addresses);
                if (addresses.length > 0) {
                    setSelectedAddressId(addresses[0].id); // Default to first saved address
                }
            })
            .catch(err => toast({ title: "Could not load saved addresses", variant: "destructive" }))
            .finally(() => setLoadingAddresses(false));
    }
  }, [user, toast, firestore]);


  const form = useForm<DeliveryFormValues>({
    resolver: zodResolver(deliverySchema),
    defaultValues: {
      recipientName: "",
      recipientPhone: "",
      address: "",
      city: "",
      postalCode: "",
      specialInstructions: "",
    },
  });
  
  useEffect(() => {
    if (user && deliveryFor === 'self') {
      form.setValue('recipientName', user.fullName || '');
      form.setValue('recipientPhone', user.phone || '');
    } else {
      // Clear fields when switching to "other" to avoid confusion
      form.setValue('recipientName', '');
      form.setValue('recipientPhone', '');
    }
  }, [user, deliveryFor, form]);
  
  useEffect(() => {
    if (selectedAddressId !== 'new') {
        const selected = savedAddresses.find(addr => addr.id === selectedAddressId);
        if (selected) {
            form.setValue('address', selected.address);
            form.setValue('city', selected.city);
            form.setValue('postalCode', selected.postalCode);
        }
    } else {
        form.setValue('address', '');
        form.setValue('city', '');
        form.setValue('postalCode', '');
    }
  }, [selectedAddressId, savedAddresses, form]);


  const onSubmit = async (values: DeliveryFormValues) => {
    setLoading(true);
    try {
      // Save delivery details to session storage to pass to the next step
      sessionStorage.setItem('deliveryDetails', JSON.stringify(values));
      router.push('/checkout/summary');
    } catch (error) {
      console.error("Failed to save delivery details:", error);
      toast({ title: "An unexpected error occurred", variant: "destructive" });
    } finally {
        setLoading(false);
    }
  };
  
  if (!isLoggedIn || totalItems === 0) {
     return (
      <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading checkout...</p>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">Checkout - Step 1 of 2</h1>
        <p className="text-lg text-muted-foreground mt-2">Confirm your delivery information.</p>
      </header>

      <div className="max-w-2xl mx-auto">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl font-headline">Delivery Information</CardTitle>
              </CardHeader>
              <CardContent>
                 <div className="space-y-2 mb-6">
                    <Label className="text-base font-semibold">This order is for:</Label>
                    <RadioGroup 
                        defaultValue="self" 
                        onValueChange={(value: 'self' | 'other') => setDeliveryFor(value)} 
                        className="flex gap-4"
                    >
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="self" id="r1" />
                            <Label htmlFor="r1" className="cursor-pointer font-normal">Myself</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="other" id="r2" />
                            <Label htmlFor="r2" className="cursor-pointer font-normal">Someone Else</Label>
                        </div>
                    </RadioGroup>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField control={form.control} name="recipientName" render={({ field }) => ( <FormItem><FormLabel>Recipient's Full Name</FormLabel><FormControl><Input placeholder="John Doe" {...field} /></FormControl><FormMessage /></FormItem> )} />
                  <FormField control={form.control} name="recipientPhone" render={({ field }) => ( <FormItem><FormLabel>Recipient's Phone Number</FormLabel><FormControl><Input placeholder="+1234567890" {...field} /></FormControl><FormMessage /></FormItem> )} />
                </div>
                 
                 <Separator className="my-6"/>

                <div>
                    <Label className="text-base font-semibold mb-4 block">Delivery Address</Label>
                    {loadingAddresses ? <Loader2 className="animate-spin" /> : (
                         <RadioGroup 
                            value={selectedAddressId}
                            onValueChange={(value) => setSelectedAddressId(value)}
                            className="space-y-2"
                        >
                            {savedAddresses.map(addr => (
                                <Label key={addr.id} htmlFor={addr.id} className="flex items-start gap-4 p-4 border rounded-md cursor-pointer hover:bg-accent has-[:checked]:bg-primary/10 has-[:checked]:border-primary">
                                    <RadioGroupItem value={addr.id} id={addr.id} />
                                    <div className="text-sm">
                                        <p className="font-semibold">{addr.label}</p>
                                        <p className="text-muted-foreground">{addr.address}, {addr.city}, {addr.postalCode}</p>
                                    </div>
                                </Label>
                            ))}
                            <Label htmlFor="new" className="flex items-start gap-4 p-4 border rounded-md cursor-pointer hover:bg-accent has-[:checked]:bg-primary/10 has-[:checked]:border-primary">
                                <RadioGroupItem value="new" id="new" />
                                <div className="text-sm">
                                    <p className="font-semibold flex items-center gap-2"><PlusCircle className="h-4 w-4" /> Use a new address</p>
                                </div>
                            </Label>
                         </RadioGroup>
                    )}
                </div>

                {selectedAddressId === 'new' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 border-t pt-6">
                    <FormField control={form.control} name="address" render={({ field }) => ( <FormItem className="md:col-span-2"><FormLabel>Street Address</FormLabel><FormControl><Input placeholder="123 Foodie Lane" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="city" render={({ field }) => ( <FormItem><FormLabel>City</FormLabel><FormControl><Input placeholder="Flavor Town" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="postalCode" render={({ field }) => ( <FormItem><FormLabel>Postal Code</FormLabel><FormControl><Input placeholder="123456" {...field} /></FormControl><FormMessage /></FormItem> )} />
                  </div>
                )}
                 
                <Separator className="my-6" />

                <FormField control={form.control} name="specialInstructions" render={({ field }) => ( <FormItem><FormLabel>Special Instructions (Optional)</FormLabel><FormControl><Textarea placeholder="e.g., no onions, call upon arrival" {...field} /></FormControl><FormMessage /></FormItem> )} />
              </CardContent>
            </Card>
            
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <ArrowRight className="mr-2 h-5 w-5" />}
              Proceed to Summary & Payment
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
