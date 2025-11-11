
import { getRestaurants } from "@/data/db";
import { RestaurantPreviewCard } from "@/components/restaurants/restaurant-preview-card";
import type { Restaurant, MenuItem } from "@/types";
import { RestaurantSearch } from "@/components/restaurants/restaurant-search";
import { foodSearch } from "@/ai/flows/food-search-flow";
import { generateAndAddDish } from "@/ai/flows/generate-and-add-dish-flow";
import { MenuItemCard } from "@/components/restaurants/menu-item";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Lightbulb, Loader2 } from "lucide-react";
import { initializeFirebase } from "@/firebase";

interface RestaurantsPageProps {
  searchParams?: {
    q?: string;
  };
}

// This page is a Server Component by default
export default async function RestaurantsPage({ searchParams }: RestaurantsPageProps) {
  const { firestore } = initializeFirebase();
  const allRestaurants = await getRestaurants(firestore);
  const query = searchParams?.q?.toLowerCase() || "";

  // Only show active and approved restaurants to customers
  const availableRestaurants: Restaurant[] = allRestaurants.filter(r => r.isActive && r.verificationStatus === 'approved');
  
  let dishSearchResults: MenuItem[] = [];
  let generatedDish: MenuItem | null = null;
  let searchPerformed = false;

  if (query) {
    searchPerformed = true;
    // Use the AI flow to get a list of potential dish names
    const searchResults = await foodSearch({ query });
    const searchTerms = searchResults.dishNames.map(name => name.toLowerCase());

    const restaurantMap = new Map(availableRestaurants.map(r => [r.id, r]));

    // Instead of filtering restaurants, we now collect all matching menu items
    availableRestaurants.forEach(restaurant => {
      restaurant.menu?.forEach(item => {
        const itemMatches = searchTerms.some(term => 
          item.name.toLowerCase().includes(term) || 
          item.description.toLowerCase().includes(term) ||
          item.category.toLowerCase().includes(term)
        );
        if (itemMatches) {
          const restaurantDetails = restaurantMap.get(restaurant.id);
          dishSearchResults.push({ 
            ...item, 
            restaurantId: restaurant.id,
            // Attach restaurant-level data for the card
            // @ts-ignore
            restaurantName: restaurantDetails?.name,
            // @ts-ignore
            deliveryTime: restaurantDetails?.deliveryTime,
          });
        }
      });
    });

    // If no results are found, trigger the on-the-fly generation
    if (dishSearchResults.length === 0) {
      console.log(`No results for "${query}", attempting to generate dish...`);
      const generationResult = await generateAndAddDish({ dishName: query });
      if (generationResult && generationResult.createdDish) {
        console.log("Dish generated successfully:", generationResult.createdDish);
        
        const restaurantDetails = restaurantMap.get(generationResult.createdDish.restaurantId);
        generatedDish = {
          ...generationResult.createdDish,
          // @ts-ignore
          restaurantName: restaurantDetails?.name,
          // @ts-ignore
          deliveryTime: restaurantDetails?.deliveryTime,
        };
      } else {
        console.log("Dish generation failed or returned null.");
      }
    }
  }


  return (
    <div className="container py-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">Discover Delicious</h1>
        <p className="text-lg text-muted-foreground mt-2">Find your next favorite meal from our curated list of restaurants.</p>
      </header>
      
      <div className="mb-8 max-w-xl mx-auto">
        <RestaurantSearch initialQuery={query} />
      </div>

      {searchPerformed ? (
        // Display dish-first search results
        dishSearchResults.length > 0 ? (
          <div>
            <h2 className="text-2xl font-bold font-headline mb-6">Showing results for "{query}"</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {dishSearchResults.map((item) => (
                <MenuItemCard key={`${item.restaurantId}-${item.id}`} item={item} />
              ))}
            </div>
          </div>
        ) : generatedDish ? (
           <div>
            <h2 className="text-2xl font-bold font-headline mb-6">We found something special for "{query}"!</h2>
             <Alert className="mb-6 bg-green-500/10 border-green-500/30">
              <Lightbulb className="h-4 w-4" />
              <AlertTitle>Voilà!</AlertTitle>
              <AlertDescription>
                This dish was just created for you by our AI chef and added to a restaurant menu.
              </AlertDescription>
            </Alert>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              <MenuItemCard item={generatedDish} />
            </div>
          </div>
        ) : (
          <div className="text-center py-10 max-w-lg mx-auto">
             <Alert>
              <Lightbulb className="h-4 w-4" />
              <AlertTitle>No Results Found</AlertTitle>
              <AlertDescription>
                We couldn't find any dishes matching "{query}". Please try a different search term.
              </AlertDescription>
            </Alert>
          </div>
        )
      ) : (
        // Display all restaurants if no search query
        availableRestaurants.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {availableRestaurants.map((restaurant) => (
              <RestaurantPreviewCard key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-10">
            There are currently no restaurants available. Please check back later.
          </p>
        )
      )}
    </div>
  );
}
