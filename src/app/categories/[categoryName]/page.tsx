
import { getRestaurants } from "@/data/db";
import { MenuItemCard } from "@/components/restaurants/menu-item";
import type { MenuItem, Restaurant } from "@/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Utensils } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { initializeFirebase } from "@/firebase";

interface CategoryPageParams {
  params: {
    categoryName: string;
  };
}

// This page is a Server Component by default
export default async function CategoryPage({ params }: CategoryPageParams) {
  const { firestore } = initializeFirebase();
  const allRestaurants = await getRestaurants(firestore);
  const categoryName = decodeURIComponent(params.categoryName);

  // Only show items from active and approved restaurants
  const availableRestaurants: Restaurant[] = allRestaurants.filter(r => r.isActive && r.verificationStatus === 'approved');
  
  const itemsInCategory: MenuItem[] = [];
  availableRestaurants.forEach(restaurant => {
    restaurant.menu?.forEach(item => {
      if (item.category.toLowerCase() === categoryName.toLowerCase()) {
        itemsInCategory.push({ 
          ...item,
          // Attach restaurant details for the card
          // @ts-ignore
          restaurantName: restaurant.name,
          // @ts-ignore
          deliveryTime: restaurant.deliveryTime,
        });
      }
    });
  });

  return (
    <div className="container py-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">
          {categoryName}
        </h1>
        <p className="text-lg text-muted-foreground mt-2">
          Discover all the delicious {categoryName.toLowerCase()} options from our partner restaurants.
        </p>
      </header>
      
      {itemsInCategory.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {itemsInCategory.map((item) => (
            <MenuItemCard key={`${item.restaurantId}-${item.id}`} item={item} />
          ))}
        </div>
      ) : (
        <div className="text-center py-10 max-w-lg mx-auto">
           <Alert>
            <Utensils className="h-4 w-4" />
            <AlertTitle>No Items Found in this Category</AlertTitle>
            <AlertDescription>
              It looks like there are no items available for "{categoryName}" right now. Please check back later or browse other categories.
            </AlertDescription>
          </Alert>
          <Button asChild variant="outline" className="mt-6">
            <Link href="/categories">Browse Other Categories</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
