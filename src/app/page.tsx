
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { RestaurantPreviewCard } from "@/components/restaurants/restaurant-preview-card";
import { getRestaurants } from "@/data/db";
import type { Restaurant } from "@/types";
import { Loader2, Search, Utensils, Rocket, Bike, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function HomePage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Looping typewriter effect logic
  const subtitleText = "Discover local favorites and get them delivered to your doorstep. Quick, easy, and always delicious!";
  const [typedSubtitle, setTypedSubtitle] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const handleTyping = () => {
      const fullText = subtitleText;
      
      if (isDeleting) {
        // Handle deleting
        if (typedSubtitle.length > 0) {
          setTypedSubtitle(prev => prev.slice(0, -1));
        } else {
          // Finished deleting, start typing again
          setIsDeleting(false);
        }
      } else {
        // Handle typing
        if (typedSubtitle.length < fullText.length) {
          setTypedSubtitle(prev => fullText.slice(0, prev.length + 1));
        } else {
          // Finished typing, pause and then start deleting
          setTimeout(() => setIsDeleting(true), 2500);
        }
      }
    };

    const typingSpeed = isDeleting ? 30 : 60; // Faster typing speed
    const typingTimeout = setTimeout(handleTyping, typingSpeed);

    return () => clearTimeout(typingTimeout);
  }, [typedSubtitle, isDeleting, subtitleText]);

  // Effect for restaurant fetching
  useEffect(() => {
    const fetchRestaurants = async () => {
      setLoading(true);
      try {
        const allRestaurants = await getRestaurants();
        const approvedRestaurants = allRestaurants.filter(r => r.isActive && r.verificationStatus === 'approved');
        setRestaurants(approvedRestaurants);
      } catch (error) {
        console.error("Failed to fetch restaurants for homepage:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, []);

  return (
    <>
      {/* Hero Section */}
      <section className="py-20 md:py-28 bg-primary text-primary-foreground text-center relative overflow-hidden">
         <div className="absolute inset-0 bg-gradient-to-br from-primary via-orange-500 to-amber-500 opacity-90"></div>
         <div className="container relative z-10">
            <Utensils className="h-16 w-16 mx-auto mb-6" />
            <h1 className="text-5xl md:text-6xl font-bold font-headline tracking-tight animate-fade-in-down">
                Your Cravings, Delivered Fast.
            </h1>
            <p className="mt-4 text-lg md:text-xl text-primary-foreground/90 max-w-2xl mx-auto min-h-[56px] md:min-h-[56px]">
                {typedSubtitle}
                <span className="animate-pulse ml-0.5">|</span>
            </p>
            <div className="mt-8 max-w-lg mx-auto animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                        type="search"
                        placeholder="What are you craving today?"
                        className="w-full h-14 pl-12 pr-32 rounded-full shadow-lg text-card-foreground placeholder:text-muted-foreground"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                router.push('/restaurants');
                            }
                        }}
                    />
                    <Button 
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-10 rounded-full px-6 bg-accent text-accent-foreground hover:bg-accent/90"
                        onClick={() => router.push('/restaurants')}
                    >
                        Find Food
                    </Button>
                </div>
            </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-secondary/30">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold font-headline text-primary">Dinner in just a few clicks</h2>
            <p className="text-lg text-muted-foreground mt-2">Follow these simple steps to get your food delivered.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div className="flex flex-col items-center p-4">
              <div className="flex items-center justify-center h-20 w-20 rounded-full bg-primary/10 mb-4 border-2 border-primary/20">
                <Search className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 font-headline">1. Find Your Food</h3>
              <p className="text-muted-foreground">Browse through hundreds of local restaurants and discover new flavors.</p>
            </div>
            <div className="flex flex-col items-center p-4">
              <div className="flex items-center justify-center h-20 w-20 rounded-full bg-primary/10 mb-4 border-2 border-primary/20">
                <Utensils className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 font-headline">2. Place Your Order</h3>
              <p className="text-muted-foreground">Add your favorite dishes to the cart and checkout securely in seconds.</p>
            </div>
            <div className="flex flex-col items-center p-4">
              <div className="flex items-center justify-center h-20 w-20 rounded-full bg-primary/10 mb-4 border-2 border-primary/20">
                <Bike className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 font-headline">3. Get It Delivered</h3>
              <p className="text-muted-foreground">Our delivery partners will bring your order to your doorstep, hot and ready.</p>
            </div>
          </div>
        </div>
      </section>


      {/* Featured Restaurants Section */}
      <section className="py-20">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold font-headline text-primary">Featured Restaurants</h2>
            <p className="text-lg text-muted-foreground mt-2">Handpicked for you. The best flavors in town.</p>
          </div>
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {restaurants.slice(0, 4).map((restaurant) => (
                  <RestaurantPreviewCard key={restaurant.id} restaurant={restaurant} />
                ))}
              </div>
              {restaurants.length > 4 && (
                <div className="text-center mt-12">
                  <Button variant="outline" size="lg" asChild>
                    <Link href="/restaurants">
                      View All Restaurants <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
      
      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-headline mb-4">Become a Partner</h2>
          <p className="text-lg md:text-xl mb-8 max-w-3xl mx-auto">
            Grow your business and reach more customers by joining the SwiftBites platform.
          </p>
          <Button size="lg" variant="secondary" asChild>
            <Link href="/partner-with-us">
              Partner With Us <Rocket className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
