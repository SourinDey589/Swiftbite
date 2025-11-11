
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
import { useState, useEffect, useMemo } from "react";
import { Loader2, ShieldCheck, Lock, ArrowLeft, CreditCard, Wallet, Banknote, Truck } from "lucide-react";
import { createOrder } from "@/data/db";
import type { OrderItem, PaymentMethod } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import type { DeliveryFormValues } from "../page";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useFirestore } from "@/firebase";


const paymentSchema = z.object({
  paymentMethod: z.enum(["card", "wallet", "upi", "cod"], {
    required_error: "You need to select a payment method.",
  }),
  // These fields are for UI simulation and are optional. They won't be stored.
  cardNumber: z.string().optional(),
  cardName: z.string().optional(),
  cardExpiry: z.string().optional(),
  cardCvc: z.string().optional(),
  upiId: z.string().optional(),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

export default function CheckoutSummaryPage() {
  const { subCarts, totalPrice, totalItems, clearCart } = useCart();
  const { user, isLoggedIn, refreshUser } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();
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
      paymentMethod: "card",
    },
  });
  
  const deliveryFeePerRestaurant = 2.99;
  const taxRate = 0.08;

  const totalDeliveryFee = subCarts.length * deliveryFeePerRestaurant;
  const totalTaxes = totalPrice * taxRate;
  const grandTotal = totalPrice + totalDeliveryFee + totalTaxes;

  const orderTotal = useMemo(() => {
    // Consistent total calculation
    return grandTotal;
  }, [grandTotal]);

  const isWalletDisabled = useMemo(() => {
    if (!user || user.walletBalance === undefined) return true;
    return user.walletBalance < orderTotal;
  }, [user, orderTotal]);


  const onSubmit = async (values: PaymentFormValues) => {
    if (!user || !deliveryDetails || subCarts.length === 0) return;
    
    if (values.paymentMethod === 'wallet' && isWalletDisabled) {
        toast({ title: "Insufficient Balance", description: "Your wallet balance is too low for this order.", variant: "destructive" });
        return;
    }

    setLoading(true);

    // Simulate payment gateway interaction for non-wallet/cod methods
    if (!['cod', 'wallet'].includes(values.paymentMethod)) {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate 2s delay
    }

    try {
      // Create a separate order for each sub-cart
      const orderPromises = subCarts.map(cart => {
        const restaurantSubtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const restaurantTax = restaurantSubtotal * taxRate;
        const restaurantTotal = restaurantSubtotal + deliveryFeePerRestaurant + restaurantTax;
        
        return createOrder(firestore, {
          userId: user.uid,
          restaurantId: cart.restaurantId,
          restaurantName: cart.restaurantName,
          items: cart.items,
          totalAmount: restaurantTotal,
          deliveryAddress: `${deliveryDetails.address}, ${deliveryDetails.city}, ${deliveryDetails.postalCode}`,
          recipientName: deliveryDetails.recipientName,
          recipientPhone: deliveryDetails.recipientPhone,
          paymentMethod: values.paymentMethod as PaymentMethod,
        });
      });

      const createdOrders = await Promise.all(orderPromises);
      
      // Refresh user data to get latest wallet balance after order
      await refreshUser();

      toast({
        title: "Orders Placed Successfully!",
        description: `Your ${createdOrders.length} orders have been confirmed.`,
        variant: "default",
      });
      
      sessionStorage.removeItem('deliveryDetails');
      clearCart();
      router.push(`/my-orders`);

    } catch (error: any) {
      console.error("Order placement error:", error);
      toast({
        title: "Order Failed",
        description: error.message || "There was an issue placing your order. Please try again.",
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

  const selectedPaymentMethod = form.watch("paymentMethod");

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
                     {subCarts.map(cart => (
                       <div key={cart.restaurantId} className="space-y-2 pb-4 border-b last:border-b-0">
                          <h3 className="font-semibold text-primary">{cart.restaurantName}</h3>
                          {cart.items.map(item => (
                              <div key={item.id} className="flex justify-between items-center text-sm ml-4">
                                  <span>{item.name} x {item.quantity}</span>
                                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                              </div>
                          ))}
                       </div>
                     ))}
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
                        <div className="flex justify-between"><span className="text-muted-foreground">Delivery Fees ({subCarts.length} x ${deliveryFeePerRestaurant.toFixed(2)})</span><span>${totalDeliveryFee.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Taxes (8%)</span><span>${totalTaxes.toFixed(2)}</span></div>
                        <Separator />
                        <div className="flex justify-between font-bold text-lg"><span>Total</span><span>${grandTotal.toFixed(2)}</span></div>
                     </div>
                </CardContent>
                <CardHeader>
                    <Button variant="outline" onClick={() => router.back()}><ArrowLeft className="mr-2 h-4 w-4" /> Go Back to Edit</Button>
                </CardHeader>
            </Card>


            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl font-headline flex items-center gap-2"><Lock className="h-5 w-5 text-primary" /> Select Payment Method</CardTitle>
                <CardDescription>Your payment information is encrypted and secure.</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                    <form id="payment-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                         <FormField
                            control={form.control}
                            name="paymentMethod"
                            render={({ field }) => (
                                <FormItem className="space-y-3">
                                <FormControl>
                                    <RadioGroup
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                        className="grid grid-cols-2 gap-4"
                                    >
                                        <Label htmlFor="card" className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground has-[:checked]:border-primary cursor-pointer">
                                            <RadioGroupItem value="card" id="card" className="sr-only" />
                                            <CreditCard className="mb-3 h-6 w-6" /> Card
                                        </Label>
                                         <Label htmlFor="wallet" className={`flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground has-[:checked]:border-primary ${isWalletDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
                                            <RadioGroupItem value="wallet" id="wallet" className="sr-only" disabled={isWalletDisabled} />
                                            <Wallet className="mb-3 h-6 w-6" /> 
                                            <div>Wallet</div>
                                            <div className="text-xs text-muted-foreground">${(user?.walletBalance ?? 0).toFixed(2)}</div>
                                        </Label>
                                         <Label htmlFor="upi" className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground has-[:checked]:border-primary cursor-pointer">
                                            <RadioGroupItem value="upi" id="upi" className="sr-only" />
                                            <Banknote className="mb-3 h-6 w-6" /> UPI
                                        </Label>
                                         <Label htmlFor="cod" className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground has-[:checked]:border-primary cursor-pointer">
                                            <RadioGroupItem value="cod" id="cod" className="sr-only" />
                                            <Truck className="mb-3 h-6 w-6" /> Cash on Delivery
                                        </Label>
                                    </RadioGroup>
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />

                        <Separator className="my-4" />

                        {selectedPaymentMethod === 'card' && (
                            <div className="space-y-4 p-4 border rounded-lg animate-fade-in-down">
                                <h3 className="font-semibold">Enter Card Details</h3>
                                <FormField control={form.control} name="cardNumber" render={({ field }) => ( <FormItem><FormLabel>Card Number</FormLabel><FormControl><Input placeholder="1234 5678 9101 1121" {...field} /></FormControl></FormItem> )}/>
                                <FormField control={form.control} name="cardName" render={({ field }) => ( <FormItem><FormLabel>Name on Card</FormLabel><FormControl><Input placeholder="John Doe" {...field} /></FormControl></FormItem> )}/>
                                <div className="grid grid-cols-2 gap-4">
                                  <FormField control={form.control} name="cardExpiry" render={({ field }) => ( <FormItem><FormLabel>Expiry (MM/YY)</FormLabel><FormControl><Input placeholder="08/28" {...field} /></FormControl></FormItem> )}/>
                                  <FormField control={form.control} name="cardCvc" render={({ field }) => ( <FormItem><FormLabel>CVC</FormLabel><FormControl><Input placeholder="123" {...field} /></FormControl></FormItem> )}/>
                                </div>
                            </div>
                        )}
                        {selectedPaymentMethod === 'upi' && (
                            <div className="space-y-4 p-4 border rounded-lg animate-fade-in-down">
                               <h3 className="font-semibold">Enter UPI ID</h3>
                               <FormField control={form.control} name="upiId" render={({ field }) => ( <FormItem><FormLabel>UPI ID</FormLabel><FormControl><Input placeholder="yourname@bank" {...field} /></FormControl></FormItem> )}/>
                            </div>
                        )}
                        {selectedPaymentMethod === 'wallet' && (
                           <div className="p-4 border rounded-lg animate-fade-in-down text-center">
                              <h3 className="font-semibold">Pay with SwiftBites Wallet</h3>
                              <p className="text-muted-foreground text-sm">Your balance of <span className="font-bold text-primary">${(user?.walletBalance ?? 0).toFixed(2)}</span> will be used.</p>
                           </div>
                        )}
                         {selectedPaymentMethod === 'cod' && (
                           <div className="p-4 border rounded-lg animate-fade-in-down text-center">
                              <h3 className="font-semibold">Cash on Delivery</h3>
                              <p className="text-muted-foreground text-sm">Please have the exact amount ready for the delivery agent.</p>
                           </div>
                        )}
                    </form>
                </Form>
              </CardContent>
            </Card>
            
            <Button type="submit" form="payment-form" size="lg" className="w-full" disabled={loading}>
              {loading ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <ShieldCheck className="mr-2 h-5 w-5" />
                )}
                {loading ? "Processing..." : selectedPaymentMethod === 'cod' ? "Place Order" : `Pay Securely`}
            </Button>
        </div>
      </div>
    </div>
  );
}
