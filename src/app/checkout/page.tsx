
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
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Loader2, ShieldCheck, Lock, Home, PlusCircle } from "lucide-react";
import { createOrder, getRestaurantById, getUserAddresses } from "@/data/db";
import type { OrderItem, Address } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";


const checkoutSchema = z.object({
  recipientName: z.string().min(2, "Name is too short"),
  recipientPhone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number"),
  address: z.string().min(5, "Address is too short"),
  city: z.string().min(2, "City is too short"),
  postalCode: z.string().regex(/^\d{5,6}$/, "Invalid postal code."),
  cardNumber: z.string().regex(/^\d{16}$/, "Invalid card number (must be 16 digits)"),
  expiryDate: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Invalid expiry date (MM/YY)"),
  cvc: z.string().regex(/^\d{3,4}$/, "Invalid CVC (must be 3 or 4 digits)"),
  specialInstructions: z.string().optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export default function CheckoutPage() {
  const { cartItems, totalPrice, totalItems, clearCart } = useCart();
  const { user, isLoggedIn } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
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
    if (user) {
        setLoadingAddresses(true);
        getUserAddresses(user.uid)
            .then(addresses => {
                setSavedAddresses(addresses);
                if (addresses.length > 0) {
                    setSelectedAddressId(addresses[0].id); // Default to first saved address
                }
            })
            .catch(err => toast({ title: "Could not load saved addresses", variant: "destructive" }))
            .finally(() => setLoadingAddresses(false));
    }
  }, [user, toast]);


  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      recipientName: "",
      recipientPhone: "",
      address: "",
      city: "",
      postalCode: "",
      cardNumber: "",
      expiryDate: "",
      cvc: "",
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


  const onSubmit = async (values: CheckoutFormValues) => {
    if (!user || cartItems.length === 0) return;
    setLoading(true);

    // For simplicity, assume all items are from the same restaurant
    const restaurantId = cartItems[0]?.restaurantId;
    const restaurant = restaurantId ? await getRestaurantById(restaurantId) : undefined;

    const orderItems: OrderItem[] = cartItems.map(item => ({
      menuItemId: item.id,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
    }));

    try {
      const newOrder = await createOrder({
        userId: user.uid,
        restaurantId: restaurantId || "unknown-restaurant",
        restaurantName: restaurant?.name || "Unknown Restaurant",
        restaurantAddress: restaurant?.address || "Address not available",
        items: orderItems,
        totalAmount: totalPrice + 2.99 + totalPrice * 0.08, // Match cart total
        deliveryAddress: `${values.address}, ${values.city}, ${values.postalCode}`,
        recipientName: values.recipientName,
        recipientPhone: values.recipientPhone,
        // specialInstructions: values.specialInstructions // Add if needed
      });
      
      toast({
        title: "Order Placed Successfully!",
        description: `Your order #${newOrder.id} is confirmed.`,
        variant: "default",
      });
      clearCart();
      router.push(`/orders/${newOrder.id}`);
    } catch (error) {
      console.error("Order placement error:", error);
      toast({
        title: "Order Failed",
        description: "There was an issue placing your order. Please try again.",
        variant: "destructive",
      });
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
        <h1 className="text-4xl font-bold font-headline text-primary">Checkout</h1>
        <p className="text-lg text-muted-foreground mt-2">Almost there! Just a few more details.</p>
      </header>

      <div className="grid md:grid-cols-3 gap-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 md:col-span-2">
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

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl font-headline flex items-center gap-2"><Lock className="h-5 w-5 text-primary" /> Secure Payment</CardTitle>
                <CardDescription>Your payment information is encrypted and secure.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="cardNumber" render={({ field }) => ( <FormItem className="md:col-span-2"><FormLabel>Card Number</FormLabel><FormControl><Input placeholder="•••• •••• •••• ••••" {...field} /></FormControl><FormMessage /></FormItem> )} />
                <FormField control={form.control} name="expiryDate" render={({ field }) => ( <FormItem><FormLabel>Expiry Date</FormLabel><FormControl><Input placeholder="MM/YY" {...field} /></FormControl><FormMessage /></FormItem> )} />
                <FormField control={form.control} name="cvc" render={({ field }) => ( <FormItem><FormLabel>CVC</FormLabel><FormControl><Input placeholder="123" {...field} /></FormControl><FormMessage /></FormItem> )} />
              </CardContent>
            </Card>
            
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <ShieldCheck className="mr-2 h-5 w-5" />}
              Place Secure Order
            </Button>
          </form>
        </Form>

        <div className="md:col-span-1">
           <Card className="shadow-lg sticky top-24">
            <CardHeader><CardTitle className="text-xl font-headline">Order Summary</CardTitle></CardHeader>
            <CardContent className="space-y-3">
                {cartItems.map(item => (
                    <div key={item.id} className="flex justify-between items-center text-sm">
                        <span>{item.name} x {item.quantity}</span>
                        <span>${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                ))}
                <Separator />
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>${totalPrice.toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Delivery Fee</span><span>$2.99</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Taxes</span><span>${(totalPrice * 0.08).toFixed(2)}</span></div>
                <Separator />
                <div className="flex justify-between font-bold text-lg"><span>Total</span><span>${(totalPrice + 2.99 + totalPrice * 0.08).toFixed(2)}</span></div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
