

"use client";

import Image from "next/image";
import { PlusCircle, Star, Store, Clock } from "lucide-react";
import type { MenuItem as MenuItemType } from "@/types";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { useCart } from "@/hooks/use-cart";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { getRestaurantById } from "@/data/db";
import type { Restaurant } from "@/types";
import Link from "next/link";
import { useFirestore } from "@/firebase";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";

interface MenuItemCardProps {
  item: MenuItemType & { restaurantName?: string; deliveryTime?: string };
}

const VegNonVegIcon = ({ isVegetarian }: { isVegetarian: boolean }) => (
  <div className="absolute top-2 right-2 flex items-center justify-center">
    <div className={`h-5 w-5 rounded-full border-2 border-white shadow-md flex items-center justify-center ${isVegetarian ? 'bg-green-500' : 'bg-red-600'}`}>
      <div className="h-2.5 w-2.5 bg-white rounded-full"></div>
    </div>
  </div>
);

const StarRating = ({ rating = 0 }: { rating?: number }) => (
  <div className="flex items-center gap-0.5">
    {[...Array(5)].map((_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${i < Math.floor(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
      />
    ))}
    <span className="ml-1 text-xs text-muted-foreground">({rating.toFixed(1)})</span>
  </div>
);

export function MenuItemCard({ item }: MenuItemCardProps) {
  const { addToCart } = useCart();
  const firestore = useFirestore();
  const [restaurantName, setRestaurantName] = useState(item.restaurantName);
  const [deliveryTime, setDeliveryTime] = useState(item.deliveryTime);
  const { isLoggedIn } = useAuth();
  const router = useRouter();


  useEffect(() => {
    async function fetchRestaurantDetails() {
      if (!firestore) return;
      // Fetch only if the details aren't already provided
      if (item.restaurantId && (!item.restaurantName || !item.deliveryTime)) {
        const fetchedRestaurant = await getRestaurantById(firestore, item.restaurantId);
        if (fetchedRestaurant) {
          setRestaurantName(fetchedRestaurant.name);
          setDeliveryTime(fetchedRestaurant.deliveryTime);
        }
      }
    }
    fetchRestaurantDetails();
  }, [item.restaurantId, item.restaurantName, item.deliveryTime, firestore]);

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation(); 
    if (!isLoggedIn) {
      router.push('/login?redirect=' + window.location.pathname);
      return;
    }
    addToCart({
      ...item,
      restaurantName: restaurantName,
    });
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Card className="flex flex-col overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-300 cursor-pointer h-full">
          <CardHeader className="p-0 relative">
            <Image
              src={item.imageUrl}
              alt={item.name}
              width={300}
              height={180}
              className="object-cover w-full h-40"
              data-ai-hint={item['data-ai-hint'] || 'food item'}
            />
            <VegNonVegIcon isVegetarian={item.isVegetarian} />
          </CardHeader>
          <CardContent className="p-4 flex-grow flex flex-col">
            <div className="flex justify-between items-start">
              <CardTitle className="text-lg font-headline mb-1">{item.name}</CardTitle>
              <StarRating rating={item.rating} />
            </div>
            {restaurantName && (
              <div className="flex justify-between items-center text-xs text-muted-foreground mb-2">
                <Link href={`/restaurants/${item.restaurantId}`} className="hover:text-primary transition-colors flex items-center gap-1" onClick={e => e.stopPropagation()}>
                  <Store className="h-3 w-3" /> {restaurantName}
                </Link>
                {deliveryTime && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {deliveryTime}
                  </span>
                )}
              </div>
            )}
            <CardDescription className="text-sm text-muted-foreground mb-3 line-clamp-2 flex-grow min-h-[40px]">
              {item.description}
            </CardDescription>
            <div className="flex items-center justify-between text-sm text-muted-foreground mt-2">
                <Badge variant="outline">{item.flavorProfile}</Badge>
                <Badge variant="secondary">{item.portionSize}</Badge>
            </div>
          </CardContent>
          <CardFooter className="p-4 pt-0 mt-auto flex-col items-stretch gap-2">
             <p className="text-lg font-semibold text-primary self-start mb-2">${item.price.toFixed(2)}</p>
            <Button onClick={handleAddToCart} className="w-full" variant="default">
              <PlusCircle className="mr-2 h-5 w-5" /> Add to Cart
            </Button>
          </CardFooter>
        </Card>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[800px] p-0">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative h-64 md:h-full min-h-[300px]">
             <Image
                src={item.imageUrl}
                alt={item.name}
                layout="fill"
                objectFit="cover"
                className="rounded-l-lg"
                data-ai-hint={item['data-ai-hint'] || 'food item'}
              />
               <VegNonVegIcon isVegetarian={item.isVegetarian} />
          </div>
          <div className="p-6 flex flex-col">
            <DialogHeader>
              <div className="flex justify-between items-start">
                <DialogTitle className="text-2xl font-headline">{item.name}</DialogTitle>
                <StarRating rating={item.rating} />
              </div>
              <DialogDescription className="flex gap-2 pt-1">
                 <Badge variant="secondary">{item.category}</Badge>
                 <Badge variant="outline">{item.flavorProfile}</Badge>
              </DialogDescription>
               {restaurantName && (
                <div className="flex flex-wrap justify-between items-center text-sm text-primary mt-2 gap-2">
                  <Link href={`/restaurants/${item.restaurantId}`} className="hover:underline transition-colors flex items-center gap-1">
                    <Store className="h-4 w-4" /> From {restaurantName}
                  </Link>
                  {deliveryTime && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4" /> {deliveryTime}
                    </span>
                  )}
                </div>
              )}
            </DialogHeader>
            <div className="my-4 flex-grow">
              <p className="text-sm text-muted-foreground">{item.description}</p>
            </div>
            <div className="text-sm text-muted-foreground space-y-1 mb-4">
                <p><strong>Portion:</strong> {item.portionSize}</p>
            </div>
            <DialogFooter className="mt-auto flex-col sm:flex-col sm:items-stretch sm:space-x-0 gap-2">
              <p className="text-2xl font-bold text-primary">${item.price.toFixed(2)}</p>
              <Button onClick={() => {
                 if (!isLoggedIn) {
                    router.push('/login?redirect=' + window.location.pathname);
                    return;
                  }
                  addToCart({ ...item, restaurantName: restaurantName })
                }} size="lg" className="w-full">
                <PlusCircle className="mr-2 h-5 w-5" /> Add to Cart
              </Button>
            </DialogFooter>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
