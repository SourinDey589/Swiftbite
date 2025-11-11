
"use client";

import type { ReactNode } from "react";
import React, { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { CartItem, MenuItem } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface SubCart {
  restaurantId: string;
  restaurantName: string;
  items: CartItem[];
}

interface CartContextType {
  subCarts: SubCart[];
  addToCart: (item: MenuItem) => void;
  removeFromCart: (restaurantId: string, itemId: string) => void;
  updateQuantity: (restaurantId: string, itemId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
}

export const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [subCarts, setSubCarts] = useState<SubCart[]>(() => {
     if (typeof window !== 'undefined') {
      const savedCart = localStorage.getItem('swiftbites-cart');
      return savedCart ? JSON.parse(savedCart) : [];
    }
    return [];
  });
  const { toast } = useToast();

   useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('swiftbites-cart', JSON.stringify(subCarts));
    }
  }, [subCarts]);


  const addToCart = useCallback((item: MenuItem & { restaurantName?: string }) => {
    setSubCarts((prevCarts) => {
      const restaurantId = item.restaurantId;
      const restaurantCartIndex = prevCarts.findIndex(
        (cart) => cart.restaurantId === restaurantId
      );

      let newCarts = [...prevCarts];

      if (restaurantCartIndex > -1) {
        // Restaurant already in cart, update its items
        const newRestaurantCart = { ...newCarts[restaurantCartIndex] };
        const existingItemIndex = newRestaurantCart.items.findIndex(
          (cartItem) => cartItem.id === item.id
        );

        if (existingItemIndex > -1) {
          // Item exists, increase quantity
          const updatedItems = newRestaurantCart.items.map((cartItem, index) =>
            index === existingItemIndex
              ? { ...cartItem, quantity: cartItem.quantity + 1 }
              : cartItem
          );
          newRestaurantCart.items = updatedItems;
        } else {
          // New item for this restaurant
          newRestaurantCart.items = [...newRestaurantCart.items, { ...item, quantity: 1 }];
        }
        newCarts[restaurantCartIndex] = newRestaurantCart;
      } else {
        // New restaurant, create a new sub-cart
        newCarts = [
          ...newCarts,
          {
            restaurantId: item.restaurantId,
            restaurantName: item.restaurantName || "Unknown Restaurant",
            items: [{ ...item, quantity: 1 }],
          },
        ];
      }
      return newCarts;
    });

    toast({
      title: `${item.name} added to cart!`,
      description: `From ${item.restaurantName || "restaurant"}.`,
      variant: "default",
    });
  }, [toast]);

  const updateQuantity = useCallback((restaurantId: string, itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(restaurantId, itemId);
      return;
    }
    setSubCarts((prevCarts) =>
      prevCarts.map((cart) =>
        cart.restaurantId === restaurantId
          ? {
              ...cart,
              items: cart.items.map((item) =>
                item.id === itemId ? { ...item, quantity } : item
              ),
            }
          : cart
      )
    );
  }, []);

  const removeFromCart = useCallback((restaurantId: string, itemId: string) => {
      setSubCarts(prevCarts => {
        const newCarts = prevCarts.map(cart => {
            if (cart.restaurantId === restaurantId) {
                const newItems = cart.items.filter(item => item.id !== itemId);
                // If this was the last item, remove the sub-cart itself
                if (newItems.length === 0) {
                    return null;
                }
                return { ...cart, items: newItems };
            }
            return cart;
        }).filter(Boolean) as SubCart[]; // Filter out the nulls
        
        if (newCarts.length < prevCarts.length) {
          toast({ title: "Restaurant removed from order", variant: "default" });
        } else {
          toast({ title: "Item removed from cart", variant: "default" });
        }

        return newCarts;
      });
  }, [toast]);

  const clearCart = useCallback(() => {
    setSubCarts([]);
    toast({
      title: "Cart cleared",
      variant: "default",
    });
  }, [toast]);

  const totalItems = useMemo(() => {
    return subCarts.reduce((total, cart) => total + cart.items.reduce((sum, item) => sum + item.quantity, 0), 0);
  }, [subCarts]);

  const totalPrice = useMemo(() => {
    return subCarts.reduce((total, cart) => total + cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0), 0);
  }, [subCarts]);

  return (
    <CartContext.Provider
      value={{
        subCarts,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
