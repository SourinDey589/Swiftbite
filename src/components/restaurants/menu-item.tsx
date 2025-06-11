
"use client";

import Image from "next/image";
import { PlusCircle } from "lucide-react";
import type { MenuItem as MenuItemType } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";

interface MenuItemProps {
  item: MenuItemType;
}

export function MenuItemCard({ item }: MenuItemProps) {
  const { addToCart } = useCart();

  const handleAddToCart = () => {
    // Ensure the item being added to cart includes all necessary fields,
    // especially restaurantId if it's part of the CartItem type (it should be via MenuItemType).
    const itemToAdd = {
      ...item,
      // restaurantId is already part of MenuItemType, so it should be present
    };
    addToCart(itemToAdd);
  };

  return (
    <Card className="flex flex-col overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-300">
      <CardHeader className="p-0 relative">
        <Image
          src={item.imageUrl}
          alt={item.name}
          width={300}
          height={180}
          className="object-cover w-full h-40"
          data-ai-hint={item['data-ai-hint'] || 'food item'}
        />
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <CardTitle className="text-lg font-headline mb-1">{item.name}</CardTitle>
        <CardDescription className="text-sm text-muted-foreground mb-2 line-clamp-2 h-10">
          {item.description}
        </CardDescription>
        <p className="text-lg font-semibold text-primary">${item.price.toFixed(2)}</p>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button onClick={handleAddToCart} className="w-full" variant="default">
          <PlusCircle className="mr-2 h-5 w-5" /> Add to Cart
        </Button>
      </CardFooter>
    </Card>
  );
}

