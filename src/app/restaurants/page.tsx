
import { getRestaurants } from "@/data/db";
import { RestaurantPreviewCard } from "@/components/restaurants/restaurant-preview-card";
import type { Restaurant, MenuItem } from "@/types";
import { RestaurantSearch } from "@/components/restaurants/restaurant-search";
import { foodSearch } from "@/ai/flows/food-search-flow";
import { MenuItemCard } from "@/components/restaurants/menu-item"; // Re-using MenuItemCard for dish results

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
  
  let dishSearchResults: MenuItem[] = [];
  let filteredRestaurants = availableRestaurants;

  if (query) {
    // Use the new AI flow to get a list of potential dish names
    const searchResults = await foodSearch({ query });
    const searchTerms = searchResults.dishNames.map(name => name.toLowerCase());

    // Instead of filtering restaurants, we now collect all matching menu items
    availableRestaurants.forEach(restaurant => {
      restaurant.menu?.forEach(item => {
        const itemMatches = searchTerms.some(term => 
          item.name.toLowerCase().includes(term) || 
          item.description.toLowerCase().includes(term) ||
          item.category.toLowerCase().includes(term)
        );
        if (itemMatches) {
          dishSearchResults.push({ ...item, restaurantId: restaurant.id }); // Ensure restaurantId is attached
        }
      });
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

      {query ? (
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
        ) : (
          <p className="text-center text-muted-foreground py-10">
            No dishes found matching "{query}". Try a different search!
          </p>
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
