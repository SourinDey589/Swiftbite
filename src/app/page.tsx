

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RestaurantPreviewCard } from "@/components/restaurants/restaurant-preview-card";
import { getRestaurants } from "@/data/db";
import { Utensils, Search, ChefHat, Bike, Leaf } from "lucide-react";
import type { Restaurant } from "@/types";

// This page is a Server Component
export default async function HomePage() {
  const allRestaurants = await getRestaurants();
  // Show first 4 active and approved restaurants as featured
  const featuredRestaurants: Restaurant[] = allRestaurants.filter(r => r.isActive && r.verificationStatus === 'approved').slice(0, 4); 

  return (
    <>
      {/* Hero Section */}
      <section className="relative py-20 md:py-32 bg-gradient-to-br from-primary/80 via-primary to-orange-600 text-primary-foreground overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          {/* Decorative background SVGs or images could go here */}
        </div>
        <div className="container relative z-10 text-center">
          <Utensils className="h-16 w-16 md:h-24 md:w-24 mx-auto mb-6 text-yellow-300" />
          <h1 className="text-4xl md:text-6xl font-bold font-headline mb-6 drop-shadow-lg">
            Your Cravings, <span className="text-yellow-300">Delivered Fast.</span>
          </h1>
          <p className="text-lg md:text-xl mb-10 max-w-2xl mx-auto drop-shadow-sm">
            Discover local favorites and get them delivered to your doorstep with SwiftBites. Quick, easy, and always delicious!
          </p>
          <div className="max-w-xl mx-auto">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input 
                type="search" 
                placeholder="What are you craving today?" 
                className="w-full h-14 pl-12 pr-32 rounded-full text-lg text-foreground shadow-lg focus:ring-2 focus:ring-yellow-300"
              />
              <Button size="lg" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-accent hover:bg-accent/90 text-accent-foreground" asChild>
                <Link href="/restaurants">Find Food</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 bg-background">
        <div className="container">
          <h2 className="text-3xl font-bold text-center mb-12 font-headline text-primary">
            Get Your Meal in 3 Simple Steps
          </h2>
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div className="flex flex-col items-center p-6 bg-card rounded-lg shadow-md">
              <Search className="h-12 w-12 text-accent mb-4" />
              <h3 className="text-xl font-semibold mb-2 font-headline">1. Discover</h3>
              <p className="text-muted-foreground">Explore a wide variety of local restaurants and cuisines.</p>
            </div>
            <div className="flex flex-col items-center p-6 bg-card rounded-lg shadow-md">
              <ChefHat className="h-12 w-12 text-accent mb-4" />
              <h3 className="text-xl font-semibold mb-2 font-headline">2. Order</h3>
              <p className="text-muted-foreground">Select your favorite dishes and customize your order with ease.</p>
            </div>
            <div className="flex flex-col items-center p-6 bg-card rounded-lg shadow-md">
              <Bike className="h-12 w-12 text-accent mb-4" />
              <h3 className="text-xl font-semibold mb-2 font-headline">3. Enjoy</h3>
              <p className="text-muted-foreground">Get your food delivered quickly to your doorstep and enjoy!</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Restaurants Section */}
      <section className="py-16 bg-secondary/30">
        <div className="container">
          <div className="flex justify-between items-center mb-10">
            <h2 className="text-3xl font-bold font-headline text-primary">Featured Restaurants</h2>
            <Button variant="outline" asChild>
              <Link href="/restaurants">View All</Link>
            </Button>
          </div>
          {featuredRestaurants.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredRestaurants.map((restaurant) => (
                <RestaurantPreviewCard key={restaurant.id} restaurant={restaurant} />
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground">No featured restaurants available at the moment. Check back soon!</p>
          )}
        </div>
      </section>

      {/* Call to Action / Special Offer Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container text-center">
          <Leaf className="h-16 w-16 mx-auto mb-4 text-yellow-300" />
          <h2 className="text-3xl md:text-4xl font-bold font-headline mb-4">Fresh & Healthy Options</h2>
          <p className="text-lg md:text-xl mb-8 max-w-2xl mx-auto">
            Looking for something light and nutritious? We have a wide range of healthy choices to fuel your day.
          </p>
          <Button size="lg" variant="secondary" className="bg-yellow-300 text-primary hover:bg-yellow-400" asChild>
            <Link href="/restaurants?category=healthy">Explore Healthy Food</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
