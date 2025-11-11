
"use client";

import type { ReactNode } from "react";
import React, { createContext, useState, useMemo, useCallback } from "react";
import type { CartItem, MenuItem } from "@/types";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: MenuItem) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
}

export const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [showClearCartDialog, setShowClearCartDialog] = useState(false);
  const [pendingItem, setPendingItem] = useState<MenuItem | null>(null);
  const { toast } = useToast();

  const handleAddToCart = useCallback((item: MenuItem, clearExisting: boolean = false) => {
    setCartItems((prevItems) => {
      // If clearing existing items, start a new cart with the pending item
      if (clearExisting) {
        return [{ ...item, quantity: 1 }];
      }
      
      const existingItem = prevItems.find((cartItem) => cartItem.id === item.id);
      if (existingItem) {
        return prevItems.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }
      return [...prevItems, { ...item, quantity: 1 }];
    });
    toast({
      title: `${item.name} added to cart!`,
      description: "Successfully added to your delicious selections.",
      variant: "default",
    });
    setPendingItem(null); // Clear pending item after adding
  }, [toast]);

  const addToCart = useCallback((item: MenuItem) => {
    if (cartItems.length > 0 && cartItems[0].restaurantId !== item.restaurantId) {
      setPendingItem(item);
      setShowClearCartDialog(true);
    } else {
      handleAddToCart(item);
    }
  }, [cartItems, handleAddToCart]);


  const removeFromCart = useCallback((itemId: string) => {
    setCartItems((prevItems) => prevItems.filter((item) => item.id !== itemId));
    toast({
      title: "Item removed from cart",
      variant: "default",
    });
  }, [toast]);

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCartItems((prevItems) =>
      prevItems.map((item) =>
        item.id === itemId ? { ...item, quantity } : item
      )
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    setCartItems([]);
    toast({
      title: "Cart cleared",
      variant: "default",
    });
  }, [toast]);

  const totalItems = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + item.quantity, 0);
  }, [cartItems]);

  const totalPrice = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cartItems]);

  const confirmClearCart = () => {
    if (pendingItem) {
      handleAddToCart(pendingItem, true); // Pass true to clear cart
    }
    setShowClearCartDialog(false);
  };
  
  const cancelClearCart = () => {
    setPendingItem(null);
    setShowClearCartDialog(false);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
      }}
    >
      {children}
      <AlertDialog open={showClearCartDialog} onOpenChange={setShowClearCartDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Start a New Cart?</AlertDialogTitle>
            <AlertDialogDescription>
              Your cart contains items from a different restaurant. Would you like to clear your current cart and start a new one with this item?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelClearCart}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmClearCart}>Clear and Add</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CartContext.Provider>
  );
}
