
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Loader2, ShieldCheck, Lock, ArrowLeft } from "lucide-react";
import { createOrder, getRestaurantById } from "@/data/db";
import type { OrderItem } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import type { DeliveryFormValues } from "../page";


const paymentSchema = z.object({
  cardNumber: z.string().regex(/^\d{16}$/, "Invalid card number (must be 16 digits)"),
  expiryDate: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Invalid expiry date (MM/YY)"),
  cvc: z.string().regex(/^\d{3,4}$/, "Invalid CVC (must be 3 or 4 digits)"),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

export default function CheckoutSummaryPage() {
  const { cartItems, totalPrice, totalItems, clearCart } = useCart();
  const { user, isLoggedIn } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [deliveryDetails, setDeliveryDetails] = useState<DeliveryFormValues | null>(null);

  useEffect(() => {
    if (!isLoggedIn) {
      router.push("/login?redirect=/checkout");
      return;
    }
    
    const storedDetails = sessionStorage.getItem('deliveryDetails');
    if (!storedDetails || totalItems === 0) {
        toast({ title: "Missing details", description: "Please complete delivery information first.", variant: "destructive" });
        router.replace('/checkout');
        return;
    }
    
    setDeliveryDetails(JSON.parse(storedDetails));
  }, [isLoggedIn, totalItems, router, toast]);

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      cardNumber: "",
      expiryDate: "",
      cvc: "",
    },
  });

  const onSubmit = async (values: PaymentFormValues) => {
    if (!user || !deliveryDetails || cartItems.length === 0) return;
    setLoading(true);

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
        totalAmount: totalPrice + 2.99 + totalPrice * 0.08,
        deliveryAddress: `${deliveryDetails.address}, ${deliveryDetails.city}, ${deliveryDetails.postalCode}`,
        recipientName: deliveryDetails.recipientName,
        recipientPhone: deliveryDetails.recipientPhone,
      });
      
      toast({
        title: "Order Placed Successfully!",
        description: `Your order #${newOrder.id} is confirmed.`,
        variant: "default",
      });
      
      sessionStorage.removeItem('deliveryDetails');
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
  
  if (!deliveryDetails) {
     return (
      <div className="container py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading summary...</p>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">Checkout - Step 2 of 2</h1>
        <p className="text-lg text-muted-foreground mt-2">Review your order and make payment.</p>
      </header>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
             <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="text-xl font-headline">Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div>
                        <h3 className="font-semibold">Items</h3>
                        {cartItems.map(item => (
                            <div key={item.id} className="flex justify-between items-center text-sm ml-4">
                                <span>{item.name} x {item.quantity}</span>
                                <span>${(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                        ))}
                    </div>
                    <Separator />
                    <div>
                        <h3 className="font-semibold">Delivering To</h3>
                         <div className="text-sm text-muted-foreground ml-4">
                            <p>{deliveryDetails.recipientName}</p>
                            <p>{deliveryDetails.address}, {deliveryDetails.city}, {deliveryDetails.postalCode}</p>
                            <p>{deliveryDetails.recipientPhone}</p>
                         </div>
                    </div>
                    <Separator />
                     <div className="space-y-2">
                        <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>${totalPrice.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Delivery Fee</span><span>$2.99</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Taxes</span><span>${(totalPrice * 0.08).toFixed(2)}</span></div>
                        <Separator />
                        <div className="flex justify-between font-bold text-lg"><span>Total</span><span>${(totalPrice + 2.99 + totalPrice * 0.08).toFixed(2)}</span></div>
                     </div>
                </CardContent>
                <CardHeader>
                    <Button variant="outline" onClick={() => router.back()}><ArrowLeft className="mr-2 h-4 w-4" /> Go Back to Edit</Button>
                </CardHeader>
            </Card>


            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl font-headline flex items-center gap-2"><Lock className="h-5 w-5 text-primary" /> Secure Payment</CardTitle>
                <CardDescription>Your payment information is encrypted and secure.</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                    <form id="payment-form" onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField control={form.control} name="cardNumber" render={({ field }) => ( <FormItem className="md:col-span-2"><FormLabel>Card Number</FormLabel><FormControl><Input placeholder="•••• •••• •••• ••••" {...field} /></FormControl><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="expiryDate" render={({ field }) => ( <FormItem><FormLabel>Expiry Date</FormLabel><FormControl><Input placeholder="MM/YY" {...field} /></FormControl><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="cvc" render={({ field }) => ( <FormItem><FormLabel>CVC</FormLabel><FormControl><Input placeholder="123" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    </form>
                </Form>
              </CardContent>
            </Card>
            
            <Button type="submit" form="payment-form" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <ShieldCheck className="mr-2 h-5 w-5" />}
              Place Secure Order & Pay
            </Button>
        </div>
        
      </div>
    </div>
  );
}
