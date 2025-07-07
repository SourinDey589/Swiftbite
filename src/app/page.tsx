
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { RestaurantPreviewCard } from "@/components/restaurants/restaurant-preview-card";
import { getRestaurants } from "@/data/db";
import type { Restaurant } from "@/types";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function HomePage() {
  const { user, isLoggedIn } = useAuth();
  const router = useRouter();

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const allRestaurants = await getRestaurants();
        // Only show active and approved restaurants
        const approvedRestaurants = allRestaurants.filter(r => r.isActive && r.verificationStatus === 'approved');
        setRestaurants(approvedRestaurants.slice(0, 4)); // Show a few featured restaurants
      } catch (error) {
        console.error("Failed to fetch restaurants for homepage:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, []);

  return (
    <div className="container py-12">
      {/* Hero Section */}
      <section className="text-center mb-16">
        <h1 className="text-5xl md:text-6xl font-bold font-headline text-primary tracking-tight">
          Your Daily Dish, Delivered.
        </h1>
        <p className="mt-4 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          Craving something delicious? We deliver your favorite meals from the best local restaurants, right to your door.
        </p>
        <div className="mt-8 flex justify-center">
          <Button size="lg" asChild>
            <Link href="/restaurants">Find Restaurants</Link>
          </Button>
        </div>
      </section>

      {/* Featured Restaurants Section */}
      <section>
        <h2 className="text-3xl font-bold font-headline text-center mb-8">Featured Restaurants</h2>
        {loading ? (
          <div className="flex justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {restaurants.map((restaurant) => (
              <RestaurantPreviewCard key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>
        )}
        {restaurants.length > 0 && (
           <div className="text-center mt-10">
            <Button variant="outline" asChild>
              <Link href="/restaurants">View All Restaurants</Link>
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
