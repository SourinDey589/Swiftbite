
import { getRestaurants } from "@/data/db"; 
import { RestaurantPreviewCard } from "@/components/restaurants/restaurant-preview-card";
import type { Restaurant } from "@/types";
import { RestaurantSearch } from "@/components/restaurants/restaurant-search";
import { foodSearch } from "@/ai/flows/food-search-flow";

interface RestaurantsPageProps {
  searchParams?: {
    q?: string;
  };
}

// This page is a Server Component by default
export default async function RestaurantsPage({ searchParams }: RestaurantsPageProps) {
  const allRestaurants = await getRestaurants();
  const query = searchParams?.q?.toLowerCase() || "";

  // Only show active and approved restaurants to customers
  const availableRestaurants: Restaurant[] = allRestaurants.filter(r => r.isActive && r.verificationStatus === 'approved');
  
  let filteredRestaurants = availableRestaurants;

  if (query) {
    // Use the new AI flow to get a list of potential dish names
    const searchResults = await foodSearch({ query });
    const searchTerms = searchResults.dishNames.map(name => name.toLowerCase());

    filteredRestaurants = availableRestaurants.filter(restaurant => {
      const nameMatch = restaurant.name.toLowerCase().includes(query);
      const cuisineMatch = restaurant.cuisine.toLowerCase().includes(query);
      
      // Check if any of the AI-generated search terms match a menu item
      const menuMatch = restaurant.menu?.some(item => 
        searchTerms.some(term => 
          item.name.toLowerCase().includes(term) || 
          item.description.toLowerCase().includes(term) ||
          item.category.toLowerCase().includes(term)
        )
      );

      return nameMatch || cuisineMatch || menuMatch;
    });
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

      {filteredRestaurants.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredRestaurants.map((restaurant) => (
            <RestaurantPreviewCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      ) : (
        <p className="text-center text-muted-foreground py-10">
          No restaurants found matching "{query}". Try a different search!
        </p>
      )}
    </div>
  );
}
