
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { RestaurantPreviewCard } from "@/components/restaurants/restaurant-preview-card";
import { getRestaurants } from "@/data/db";
import type { Restaurant } from "@/types";
import {
  Loader2,
  Search,
  Utensils,
  Rocket,
  Bike,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image, { StaticImageData } from "next/image";
import { useFirestore } from "@/firebase";

import BiryaniImg from "@/components/Assets/Hero_section_food_images/Biryani.png";
import ButterChickenImg from "@/components/Assets/Hero_section_food_images/Butter Chicken.png";
import ChickenStirFryImg from "@/components/Assets/Hero_section_food_images/Chicken Stir-Fry.png";
import MargheritaPizzaImg from "@/components/Assets/Hero_section_food_images/Classic Margherita Pizza.png";
import DessertWaffleImg from "@/components/Assets/Hero_section_food_images/Dessert Waffle.png";
import ChocolateCakeImg from "@/components/Assets/Hero_section_food_images/Creamy Chocolate Cake Slice.png";
import PohaImg from "@/components/Assets/Hero_section_food_images/Poha.png";
import PavBhajiImg from "@/components/Assets/Hero_section_food_images/Pav Bhaji.png";
import PuranPoliImg from "@/components/Assets/Hero_section_food_images/Puran Poli.png";
import GrilledChickenSaladImg from "@/components/Assets/Hero_section_food_images/Grilled Chicken Salad.png";
import SpicyTacosImg from "@/components/Assets/Hero_section_food_images/Spicy Tacos.png";
import FriedRiceImg from "@/components/Assets/Hero_section_food_images/fried rice.png";
import VeggieStirFryBowlImg from "@/components/Assets/Hero_section_food_images/Veggie Stir-Fry Bowl.png";
import PizzaImg from "@/components/Assets/Hero_section_food_images/pizza.png";

const slideshowImages: StaticImageData[] = [
  BiryaniImg,
  ButterChickenImg,
  ChickenStirFryImg,
  MargheritaPizzaImg,
  DessertWaffleImg,
  ChocolateCakeImg,
  PohaImg,
  PavBhajiImg,
  PuranPoliImg,
  GrilledChickenSaladImg,
  SpicyTacosImg,
  FriedRiceImg,
  VeggieStirFryBowlImg,
  PizzaImg,
];

const dynamicTexts = [
  "Your Cravings, Delivered Fast.",
  "Late Night? We've Got You.",
  "Explore a World of Flavor.",
  "Dinner, Solved.",
];

const rotatingHeadlines = [
    "Lunchtime calling? We'll be there in a flash.",
    "Don't let hunger win. Your dinner is just a click away.",
    "Late-night cravings? We've got the cure.",
    "From our kitchen to your table, instantly.",
    "Why cook when you can click?",
    "The best meals are the ones you don't have to make.",
    "Your favorite food, delivered.",
    "Too busy for lunch? Think again.",
    "What's for dinner tonight? Let us handle that.",
    "Midnight munchies, solved.",
    "Deliciously simple, simply delivered.",
    "Turn 'hangry' into 'happy'.",
    "Your next great meal is moments away.",
    "Skip the dishes. Not the flavor.",
    "Fast, fresh, and right to your door."
];


export default function HomePage() {
  const router = useRouter();
  const firestore = useFirestore();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentImage, setCurrentImage] = useState(0);
  const [typedText, setTypedText] = useState("");
  const [textIndex, setTextIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [headlineIndex, setHeadlineIndex] = useState(0);


  const TYPING_SPEED = 100;
  const DELETING_SPEED = 50;
  const PAUSE_TIME = 2000;
  const SLIDE_INTERVAL = 4000;
  const HEADLINE_INTERVAL = 4000;

  // Typing text animation
  useEffect(() => {
    const current = dynamicTexts[textIndex];
    let timeout: NodeJS.Timeout;

    if (!isDeleting && typedText.length < current.length) {
      timeout = setTimeout(
        () => setTypedText(current.slice(0, typedText.length + 1)),
        TYPING_SPEED
      );
    } else if (isDeleting && typedText.length > 0) {
      timeout = setTimeout(
        () => setTypedText(current.slice(0, typedText.length - 1)),
        DELETING_SPEED
      );
    } else if (!isDeleting && typedText.length === current.length) {
      timeout = setTimeout(() => setIsDeleting(true), PAUSE_TIME);
    } else if (isDeleting && typedText.length === 0) {
      setIsDeleting(false);
      setTextIndex((prev) => (prev + 1) % dynamicTexts.length);
    }

    return () => clearTimeout(timeout);
  }, [typedText, isDeleting, textIndex]);

  // Auto slideshow
  useEffect(() => {
    const interval = setInterval(() => {
      handleNext();
    }, SLIDE_INTERVAL);
    return () => clearInterval(interval);
  }, []);
  
  // Rotating headlines for "How it works"
  useEffect(() => {
    const headlineInterval = setInterval(() => {
      setHeadlineIndex((prevIndex) => (prevIndex + 1) % rotatingHeadlines.length);
    }, HEADLINE_INTERVAL);
    return () => clearInterval(headlineInterval);
  }, []);

  const handleNext = () =>
    setCurrentImage((prev) => (prev + 1) % slideshowImages.length);
  const handlePrev = () =>
    setCurrentImage(
      (prev) => (prev - 1 + slideshowImages.length) % slideshowImages.length
    );

  // Fetch restaurants
  useEffect(() => {
    const fetchRestaurants = async () => {
      if (!firestore) return;
      try {
        const all = await getRestaurants(firestore);
        const approved = all.filter(
          (r) => r.isActive && r.verificationStatus === "approved"
        );
        setRestaurants(approved);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchRestaurants();
  }, [firestore]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/restaurants?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  // Scroll-based parallax for smooth Hero -> next section transition
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 300], [0, -100]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0.8]);

  return (
    <div className="scroll-smooth">
      {/* HERO SECTION */}
      <motion.section
        style={{ y: heroY, opacity: heroOpacity }}
        className="relative min-h-screen flex items-center justify-center overflow-hidden"
      >
        <div className="absolute inset-0 flex transition-transform duration-700 ease-in-out">
          <div
            className="flex w-full h-full transition-transform duration-700"
            style={{
              transform: `translateX(-${currentImage * 100}%)`,
              width: `${slideshowImages.length * 100}%`,
            }}
          >
            {slideshowImages.map((img, i) => (
              <div key={i} className="relative w-full h-screen flex-shrink-0">
                <Image
                  src={img}
                  alt={`slide-${i}`}
                  fill
                  className="object-cover"
                  priority={i === 0}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="absolute inset-0 bg-black/50" />

        <button
          onClick={handlePrev}
          className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 p-3 rounded-full text-white"
        >
          <ChevronLeft size={28} />
        </button>
        <button
          onClick={handleNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 p-3 rounded-full text-white"
        >
          <ChevronRight size={28} />
        </button>

        {/* Hero content */}
        <motion.div
          className="relative z-10 text-center px-6 sm:px-10 max-w-3xl mx-auto text-white"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: "anticipate" }}
        >
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 font-headline">
            {typedText}
            <span className="border-r-2 border-white ml-1 animate-pulse" />
          </h1>

          <motion.form
            onSubmit={handleSearchSubmit}
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="w-full max-w-xl mx-auto flex items-center bg-white rounded-full shadow-lg overflow-hidden"
          >
            <Search className="ml-4 text-gray-500" />
            <Input
              type="search"
              placeholder="Search for dishes or restaurants..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 border-0 focus:ring-0 text-gray-900 placeholder:text-gray-400"
            />
            <Button
              type="submit"
              className="rounded-none rounded-r-full h-12 px-6 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary transition-all duration-300 text-white font-semibold"
            >
              Find Food
            </Button>
          </motion.form>
        </motion.div>
      </motion.section>

      {/* HOW IT WORKS */}
      <motion.section
        className="py-20 bg-background text-center"
        initial={{ opacity: 0, y: 100 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
        viewport={{ once: true, amount: 0.3 }}
      >
        <div className="container px-4">
          <div className="text-3xl font-bold mb-2 text-primary h-10">
            <AnimatePresence mode="wait">
              <motion.h2
                key={headlineIndex}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.5 }}
              >
                {rotatingHeadlines[headlineIndex]}
              </motion.h2>
            </AnimatePresence>
          </div>
          <motion.p
            className="text-muted-foreground mb-12"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            Follow these simple steps to get your food delivered.
          </motion.p>

          <motion.div
            className="grid md:grid-cols-3 gap-10"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.4 }}
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: 0.2 },
              },
            }}
          >
            {[
              {
                icon: <Search className="h-10 w-10 text-primary" />,
                title: "1. Find Your Food",
                desc: "Browse hundreds of local restaurants.",
              },
              {
                icon: <Utensils className="h-10 w-10 text-primary" />,
                title: "2. Place Your Order",
                desc: "Checkout securely in seconds.",
              },
              {
                icon: <Bike className="h-10 w-10 text-primary" />,
                title: "3. Get It Delivered",
                desc: "Delivered to your doorstep, hot and ready.",
              },
            ].map((step, i) => (
              <motion.div
                key={i}
                className="flex flex-col items-center"
                variants={{
                  hidden: { y: 60, opacity: 0 },
                  visible: {
                    y: 0,
                    opacity: 1,
                    transition: { duration: 0.8, ease: "easeOut" },
                  },
                }}
              >
                <div className="flex items-center justify-center h-20 w-20 rounded-full bg-primary/10 mb-4 border border-primary/20">
                  {step.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                <p className="text-muted-foreground max-w-sm">{step.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </motion.section>

      {/* FEATURED RESTAURANTS with Scroll Animation */}
      <motion.section
        className="py-20 bg-secondary/30 overflow-hidden"
        initial={{ opacity: 0, y: 100 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeInOut" }}
        viewport={{ once: true, amount: 0.3 }}
      >
        <div className="container px-4">
          <motion.h2
            className="text-3xl font-bold text-center mb-8 text-primary"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          >
            Featured Restaurants
          </motion.h2>

          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          ) : (
            <motion.div
              className="flex gap-6 overflow-x-auto pb-4 scroll-smooth snap-x snap-mandatory"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 1 }}
            >
              {restaurants.slice(0, 8).map((restaurant, index) => (
                <motion.div
                  key={restaurant.id}
                  className="snap-center min-w-[280px] flex-shrink-0"
                  initial={{ y: 50, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  transition={{
                    duration: 0.6,
                    delay: index * 0.1,
                    ease: "easeOut",
                  }}
                >
                  <RestaurantPreviewCard restaurant={restaurant} />
                </motion.div>
              ))}
            </motion.div>
          )}

          {restaurants.length > 4 && (
            <div className="text-center mt-10">
              <Button asChild variant="outline" size="lg">
                <Link href="/restaurants">
                  View All Restaurants <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </motion.section>

      {/* CTA */}
      <motion.section
        className="py-20 bg-primary text-primary-foreground text-center"
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        viewport={{ once: true }}
      >
        <div className="container px-4">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Become a Partner
          </h2>
          <p className="max-w-2xl mx-auto mb-8 text-lg">
            Grow your business and reach more customers by joining the
            SwiftBites platform.
          </p>
          <Button size="lg" variant="secondary" asChild>
            <Link href="/partner-with-us">
              Partner With Us <Rocket className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </motion.section>
    </div>
  );
}
