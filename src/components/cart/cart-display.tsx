
"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart } from "@/hooks/use-cart";
import { MinusCircle, PlusCircle, Trash2, ShoppingCart, CreditCard } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

export function CartDisplay() {
  const { subCarts, removeFromCart, updateQuantity, totalItems, totalPrice, clearCart } = useCart();

  const deliveryFeePerRestaurant = 2.99;
  const taxRate = 0.08;

  const totalDeliveryFee = subCarts.length * deliveryFeePerRestaurant;
  const totalTaxes = totalPrice * taxRate;
  const grandTotal = totalPrice + totalDeliveryFee + totalTaxes;

  if (totalItems === 0) {
    return (
      <div className="text-center py-12">
        <ShoppingCart className="mx-auto h-24 w-24 text-muted-foreground mb-6" />
        <h2 className="text-2xl font-semibold mb-2 font-headline">Your Cart is Empty</h2>
        <p className="text-muted-foreground mb-6">Looks like you haven't added anything to your cart yet. Time to explore!</p>
        <Button asChild>
          <Link href="/restaurants">Browse Restaurants</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-3 gap-8">
      <div className="md:col-span-2">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold font-headline">Your Order ({totalItems} items)</h2>
             {totalItems > 0 && (
                <Button variant="outline" size="sm" onClick={clearCart} className="text-destructive hover:text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" /> Clear Entire Order
                </Button>
              )}
        </div>
        <div className="space-y-6">
          {subCarts.map((cart) => (
            <Card key={cart.restaurantId} className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl font-headline">From: {cart.restaurantName}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-6">
                  {cart.items.map((item) => (
                    <li key={item.id} className="flex items-start gap-4 pb-6 border-b last:border-b-0">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={100}
                        height={100}
                        className="rounded-md object-cover aspect-square"
                        data-ai-hint={item['data-ai-hint'] || 'food item'}
                      />
                      <div className="flex-grow">
                        <h3 className="font-semibold text-lg">{item.name}</h3>
                        <p className="text-sm text-muted-foreground">${item.price.toFixed(2)} each</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => updateQuantity(cart.restaurantId, item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                          >
                            <MinusCircle className="h-4 w-4" />
                          </Button>
                          <Input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateQuantity(cart.restaurantId, item.id, parseInt(e.target.value) || 1)}
                            className="h-8 w-14 text-center"
                            min="1"
                            aria-label="Item quantity"
                          />
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => updateQuantity(cart.restaurantId, item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                          >
                            <PlusCircle className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-lg">${(item.price * item.quantity).toFixed(2)}</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive px-1 mt-1"
                          onClick={() => removeFromCart(cart.restaurantId, item.id)}
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4 mr-1" /> Remove
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="md:col-span-1">
        <Card className="shadow-lg sticky top-24">
          <CardHeader>
            <CardTitle className="text-2xl font-headline">Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal ({totalItems} items)</span>
              <span>${totalPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Delivery Fees ({subCarts.length} x ${deliveryFeePerRestaurant.toFixed(2)})</span>
              <span>${totalDeliveryFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Taxes (8%)</span>
              <span>${totalTaxes.toFixed(2)}</span>
            </div>
            <Separator className="my-3" />
            <div className="flex justify-between font-bold text-xl">
              <span>Grand Total</span>
              <span>${grandTotal.toFixed(2)}</span>
            </div>
          </CardContent>
          <CardFooter>
            <Button asChild size="lg" className="w-full">
              <Link href="/checkout">
                <CreditCard className="mr-2 h-5 w-5" /> Proceed to Checkout
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
