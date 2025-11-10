
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { RestaurantPreviewCard } from "@/components/restaurants/restaurant-preview-card";
import { getRestaurants } from "@/data/db";
import type { Restaurant } from "@/types";
import { Loader2, Search, Utensils, Rocket, Bike, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image, { StaticImageData } from "next/image";
import HeroImg from "@/components/Assets/Hero_img.png";
import { AnimatePresence, motion } from "framer-motion";

// --- Slideshow Configuration ---
// To add more images to the slideshow, import them here and add them to the `slideshowImages` array.
import ChefHeroImage from "@/components/Assets/chief_hero_section.png";
const slideshowImages: StaticImageData[] = [
  HeroImg,
  ChefHeroImage,
  // Example of how to add more images:
  // import HeroImg3 from "@/components/Assets/HeroImg3.png";
  // Then add HeroImg3 to the array above.
];
// --- End Slideshow Configuration ---

const dynamicTexts = [
  {
    headline: "Your Cravings, Delivered Fast.",
    subtitle: "Discover local favorites and get them delivered to your doorstep. Quick, easy, and always delicious!",
  },
  {
    headline: "Late Night? We've Got You.",
    subtitle: "From pizza to pasta, satisfy your midnight munchies with our extensive late-night menu options.",
  },
  {
    headline: "Explore a World of Flavor.",
    subtitle: "Journey through different cuisines without leaving your home. Authentic tastes from every corner of the globe.",
  },
  {
    headline: "Dinner, Solved.",
    subtitle: "Too busy to cook? Let us handle dinner. Order from top-rated restaurants and enjoy a hassle-free meal.",
  },
];

const placeholderTexts = [
  "What are you craving today?",
  "Search for 'pizza'...",
  "Try 'sushi' or 'burgers'",
  "Find the best tacos near you",
  "Late night ice cream?",
];

const TYPEWRITER_SPEED = 60;
const PAUSE_DURATION = 3000;
const FADE_DURATION_MS = 700;
const SLIDESHOW_INTERVAL = 4000; // Time each slide is shown

const PLACEHOLDER_TYPE_SPEED = 100;
const PLACEHOLDER_DELETE_SPEED = 50;
const PLACEHOLDER_PAUSE = 2500;


export default function HomePage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  // States for hero text animation
  const [textIndex, setTextIndex] = useState(0);
  const [displayedSubtitle, setDisplayedSubtitle] = useState('');
  const [isHeadlineFading, setIsHeadlineFading] = useState(false);
  
  const typingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cycleTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // States for placeholder animation
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [displayedPlaceholder, setDisplayedPlaceholder] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const placeholderTypingRef = useRef<NodeJS.Timeout | null>(null);
  
  // State for image slideshow
  const [currentImageIndex, setCurrentImageIndex] = useState(0);


  // Effect for image slideshow
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentImageIndex((prevIndex) => (prevIndex + 1) % slideshowImages.length);
    }, SLIDESHOW_INTERVAL);

    return () => clearInterval(timer);
  }, []);

  // This is the core effect that manages the entire animation cycle.
  useEffect(() => {
    // Function to start the typewriter effect for the current textIndex.
    const startTypewriter = () => {
      // Clear any existing typing interval to prevent multiple running timers
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);

      const targetSubtitle = dynamicTexts[textIndex].subtitle;
      let charIndex = 0;
      setDisplayedSubtitle(''); // Reset for the new subtitle

      typingIntervalRef.current = setInterval(() => {
        if (charIndex < targetSubtitle.length) {
          setDisplayedSubtitle((prev) => prev + targetSubtitle.charAt(charIndex));
          charIndex++;
        } else {
          // Typing is complete for this subtitle
          if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
          
          // Set a timeout to start the next cycle after a pause
          cycleTimeoutRef.current = setTimeout(startNextCycle, PAUSE_DURATION);
        }
      }, TYPEWRITER_SPEED);
    };

    // Function to trigger the change to the next set of texts.
    const startNextCycle = () => {
      setIsHeadlineFading(true); // Fade out current headline
      
      // After the fade duration, update the text index which re-triggers this effect.
      setTimeout(() => {
        setTextIndex((prevIndex) => (prevIndex + 1) % dynamicTexts.length);
        setIsHeadlineFading(false);
      }, FADE_DURATION_MS);
    };

    startTypewriter();

    // Cleanup function to clear all timers when the component unmounts or textIndex changes.
    return () => {
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
      if (cycleTimeoutRef.current) clearTimeout(cycleTimeoutRef.current);
    };
  }, [textIndex]);

  // Effect for placeholder animation
  useEffect(() => {
    const handleTyping = () => {
      const currentPlaceholder = placeholderTexts[placeholderIndex];
      if (isDeleting) {
        // Deleting text
        if (displayedPlaceholder.length > 0) {
          setDisplayedPlaceholder((prev) => prev.substring(0, prev.length - 1));
        } else {
          setIsDeleting(false);
          setPlaceholderIndex((prev) => (prev + 1) % placeholderTexts.length);
        }
      } else {
        // Typing text
        if (displayedPlaceholder.length < currentPlaceholder.length) {
          setDisplayedPlaceholder((prev) => currentPlaceholder.substring(0, prev.length + 1));
        } else {
          // Pause before deleting
          setTimeout(() => setIsDeleting(true), PLACEHOLDER_PAUSE);
        }
      }
    };

    placeholderTypingRef.current = setTimeout(handleTyping, isDeleting ? PLACEHOLDER_DELETE_SPEED : PLACEHOLDER_TYPE_SPEED);

    return () => {
      if (placeholderTypingRef.current) clearTimeout(placeholderTypingRef.current);
    };
  }, [displayedPlaceholder, isDeleting, placeholderIndex]);

  // Effect for fetching restaurants (runs only once)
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
  
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const encodedQuery = encodeURIComponent(searchQuery);
    router.push(`/restaurants?q=${encodedQuery}`);
  };

  const isTyping = displayedSubtitle.length < dynamicTexts[textIndex].subtitle.length;

  return (
    <>
      {/* Hero Section */}
      <section className="relative py-20 md:py-28 overflow-hidden">
        <AnimatePresence>
            <motion.div
                key={currentImageIndex}
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.5, ease: "easeInOut" }}
                className="absolute inset-0"
            >
                <Image
                    src={slideshowImages[currentImageIndex]}
                    alt="A vibrant bowl of fresh fruits and juices, representing delicious food delivery"
                    layout="fill"
                    objectFit="cover"
                    className="z-0"
                    priority
                />
            </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-black/50 z-10" />
        <div className="container relative z-20 grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-center lg:text-left">
            <h1 className={`text-5xl md:text-6xl font-bold font-headline tracking-tight text-white transition-opacity duration-700 ${isHeadlineFading ? 'opacity-0' : 'opacity-100'}`}>
              {dynamicTexts[textIndex].headline}
            </h1>
            <p className="mt-4 text-lg md:text-xl text-gray-200 max-w-xl mx-auto lg:mx-0 min-h-[56px] md:min-h-[56px]">
              {displayedSubtitle}
              <span className={`inline-block ml-1 transition-opacity duration-300 ${isTyping ? 'animate-pulse opacity-100' : 'opacity-0'}`}>|</span>
            </p>
            <div className="mt-8 max-w-lg mx-auto lg:mx-0 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              <form onSubmit={handleSearchSubmit}>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder={displayedPlaceholder ? `${displayedPlaceholder}|` : '|'}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-14 pl-12 pr-32 rounded-full shadow-lg text-card-foreground placeholder:text-muted-foreground placeholder:transition-opacity placeholder:duration-300"
                  />
                  <Button
                    type="submit"
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-10 rounded-full px-6 bg-primary text-primary-foreground hover:bg-primary/90 animate-subtle-bounce"
                  >
                    Find Food
                  </Button>
                </div>
              </form>
            </div>
          </div>
          {/* The slideshow now acts as the background, so the static image can be removed */}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-background">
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
      <section className="py-20 bg-secondary/30">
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

    