

import { getRestaurants } from "@/data/db"; // Updated import
import { RestaurantPreviewCard } from "@/components/restaurants/restaurant-preview-card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import type { Restaurant } from "@/types";

// This page is a Server Component by default
export default async function RestaurantsPage() {
  const allRestaurants = await getRestaurants();
  
  // Only show active and approved restaurants to customers
  const restaurants: Restaurant[] = allRestaurants.filter(r => r.isActive && r.verificationStatus === 'approved');

  // TODO: Implement actual search and filtering. For now, this is just a placeholder.
  // const [searchTerm, setSearchTerm] = useState("");
  // const filteredRestaurants = restaurants.filter(r => 
  //   r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
  //   r.cuisine.toLowerCase().includes(searchTerm.toLowerCase())
  // );

  return (
    <div className="container py-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">Discover Delicious</h1>
        <p className="text-lg text-muted-foreground mt-2">Find your next favorite meal from our curated list of restaurants.</p>
      </header>
      
      {/* Placeholder for Search and Filters - would be client component */}
      <div className="mb-8 max-w-xl mx-auto">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            type="search" 
            placeholder="Search restaurants or cuisines..." 
            className="pl-10 h-12 text-base"
            // value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        {/* TODO: Add filter buttons for cuisine, rating, etc. */}
      </div>

      {restaurants.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {restaurants.map((restaurant) => (
            <RestaurantPreviewCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      ) : (
        <p className="text-center text-muted-foreground py-10">No restaurants available at the moment. Please check back later!</p>
      )}
    </div>
  );
}
