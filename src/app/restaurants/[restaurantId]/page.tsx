
import Image from "next/image";
import { getRestaurantById } from "@/data/db"; // Updated import
import { MenuItemCard } from "@/components/restaurants/menu-item";
import { Star, Clock, Utensils, MapPin, Map } from "lucide-react"; // Added Map icon
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { RestaurantMap } from "@/components/map/restaurant-map"; // Import the map component
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";


interface RestaurantPageParams {
  params: {
    restaurantId: string;
  };
}

// This page is a Server Component by default
export default async function RestaurantPage({ params }: RestaurantPageParams) {
  const restaurant = await getRestaurantById(params.restaurantId);

  if (!restaurant) {
    return (
      <div className="container py-12 text-center">
         <Alert variant="destructive" className="max-w-md mx-auto">
          <Utensils className="h-4 w-4" />
          <AlertTitle>Restaurant Not Found</AlertTitle>
          <AlertDescription>
            Sorry, we couldn't find the restaurant you're looking for. It might have moved, no longer be available, or the ID is incorrect. Ensure your Firebase Firestore database has a restaurant document with ID: {params.restaurantId} in the 'restaurants' collection.
          </AlertDescription>
        </Alert>
        <Button asChild className="mt-6">
          <Link href="/restaurants">Back to Restaurants</Link>
        </Button>
      </div>
    );
  }

  // Group menu items by category
  const menuByCategory: { [category: string]: typeof restaurant.menu } = {};
  if (restaurant.menu) {
    restaurant.menu.forEach(item => {
      if (!menuByCategory[item.category]) {
        menuByCategory[item.category] = [];
      }
      menuByCategory[item.category].push(item);
    });
  }


  return (
    <div className="container py-8">
      <header className="mb-8">
        <div className="relative w-full h-64 md:h-80 rounded-lg overflow-hidden shadow-lg mb-6">
          <Image
            src={restaurant.imageUrl || "https://placehold.co/800x400.png"}
            alt={`Banner for ${restaurant.name}`}
            layout="fill"
            objectFit="cover"
            priority
            data-ai-hint={restaurant['data-ai-hint'] || 'restaurant interior'}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 p-6 md:p-8">
            <h1 className="text-4xl md:text-5xl font-bold font-headline text-white drop-shadow-md">{restaurant.name}</h1>
            <p className="text-lg text-gray-200 mt-1 flex items-center drop-shadow-sm">
              <Utensils className="h-5 w-5 mr-2" /> {restaurant.cuisine}
            </p>
          </div>
        </div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-card rounded-lg shadow">
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                 <Badge variant="secondary" className="flex items-center gap-1 p-2 text-base">
                    <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" /> {restaurant.rating?.toFixed(1) || 'N/A'}
                </Badge>
                <span className="flex items-center gap-1 text-base">
                    <Clock className="h-5 w-5" /> {restaurant.deliveryTime}
                </span>
            </div>
             {restaurant.address && (
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" /> {restaurant.address}
                </p>
            )}
        </div>
      </header>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-10">
           {Object.keys(menuByCategory).length > 0 ? Object.entries(menuByCategory).map(([category, items]) => (
            <section key={category} className="mb-0"> {/* Removed mb-10 for spacing within grid */}
              <h2 className="text-3xl font-semibold font-headline mb-6 border-b-2 border-primary pb-2">{category}</h2>
              {items.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6"> {/* Adjusted lg/xl for better fit */}
                  {items.map((item) => (
                    <MenuItemCard key={item.id} item={item} />
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No items in this category.</p>
              )}
            </section>
          )) : (
            <Alert className="max-w-lg">
              <Utensils className="h-4 w-4" />
              <AlertTitle>Menu Coming Soon!</AlertTitle>
              <AlertDescription>
                The menu for {restaurant.name} is currently being updated or is not available in the database. Please check back shortly for delicious options!
              </AlertDescription>
            </Alert>
          )}
        </div>
        <div className="md:col-span-1">
          <Card className="sticky top-24 shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl font-headline flex items-center gap-2"><Map className="h-5 w-5 text-primary" /> Location</CardTitle>
            </CardHeader>
            <CardContent>
              {(restaurant.latitude && restaurant.longitude) ? (
                 <RestaurantMap 
                    latitude={restaurant.latitude} 
                    longitude={restaurant.longitude}
                    restaurantName={restaurant.name} 
                  />
              ) : (
                <p className="text-muted-foreground text-sm">Location data not available for this restaurant.</p>
              )}
               {restaurant.address && (
                <p className="text-sm text-muted-foreground mt-3 flex items-start gap-1.5">
                    <MapPin className="h-4 w-4 mt-0.5 shrink-0" /> {restaurant.address}
                </p>
            )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
