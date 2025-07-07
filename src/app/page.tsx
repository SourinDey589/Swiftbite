"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Star,
  Clock,
  ShoppingCart,
  Minus,
  Plus,
} from "lucide-react";
import Link from "next/link";

// Mock data based on the design
const mainFeaturedItem = {
  name: "Salad",
  image: "https://img.freepik.com/free-photo/fresh-salad-with-vegetables-herbs-side-view_140725-10815.jpg?w=740",
  imageHint: "salad bowl",
  price: 12.15,
  rating: 4.7,
  time: "10-18 mins",
  description:
    "Fresh and tasty salad with a mix of greens, chickpeas, tomatoes, and mushrooms. A healthy and delicious choice to start your day.",
};

const carouselItems = [
  {
    name: "Burger",
    image: "https://img.freepik.com/free-photo/front-view-tasty-meat-burger-with-cheese-salad-dark-background_140725-89597.jpg?w=740",
    imageHint: "burger",
    price: 8.25,
  },
  {
    name: "Cake",
    image: "https://img.freepik.com/free-photo/delicious-cake-with-fruits_23-2150747123.jpg?w=740",
    imageHint: "cake slice",
    price: 5.25,
  },
  {
    name: "Salad",
    image: "https://img.freepik.com/free-photo/salad-from-fresh-vegetables-herbs-leftover-turkey-in-bowl-menu_140725-7833.jpg?w=740",
    imageHint: "salad bowl",
    price: 6.75,
  },
  {
    name: "Pizza",
    image: "https://img.freepik.com/free-photo/top-view-pepperoni-pizza-with-mushroom-sausages-bell-pepper-olive-corn-black-wooden_141793-2158.jpg?w=996",
    imageHint: "pizza",
    price: 14.50,
  },
  {
    name: "Pasta",
    image: "https://img.freepik.com/free-photo/penne-pasta-tomato-sauce-with-chicken-tomatoes-wooden-table_2829-19744.jpg?w=996",
    imageHint: "pasta bowl",
    price: 11.00,
  },
];

export default function HomePage() {
  const [quantity, setQuantity] = useState(2);
  const totalOrder = mainFeaturedItem.price * quantity;

  const handleQuantityChange = (amount: number) => {
    setQuantity((prev) => Math.max(1, prev + amount));
  };

  return (
    <div className="w-full bg-white text-gray-800">
      <main className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 h-full w-1/2 bg-gray-800"
          style={{ borderBottomLeftRadius: '10rem' }}
        >
          {/* This is the dark, curved background */}
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 items-center min-h-[calc(100vh-8rem)] pt-12 pb-4">
            
            {/* Left Column */}
            <div className="pr-0 lg:pr-16 text-center lg:text-left">
              <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-gray-900">
                Order your
                <br />
                favourite Foods
              </h1>
              <p className="mt-6 text-lg text-gray-600 max-w-lg mx-auto lg:mx-0">
                {mainFeaturedItem.description}
              </p>

              <div className="mt-10 flex flex-col sm:flex-row items-center gap-8 justify-center lg:justify-start">
                <div>
                  <p className="text-sm text-gray-500">Total order</p>
                  <p className="text-3xl font-bold text-gray-900">
                    ${totalOrder.toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" className="rounded-full w-12 h-12" onClick={() => handleQuantityChange(-1)}>
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-2xl font-bold w-12 text-center">{quantity}</span>
                  <Button variant="outline" size="icon" className="rounded-full w-12 h-12" onClick={() => handleQuantityChange(1)}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              <div className="mt-8">
                 <Button size="lg" className="bg-gray-900 text-white hover:bg-gray-800 rounded-full w-48 h-14 text-base shadow-lg">
                    <ShoppingCart className="mr-3 h-5 w-5" />
                    Buy Now
                </Button>
              </div>
            </div>

            {/* Right Column */}
            <div className="mt-12 lg:mt-0 lg:pl-16 flex items-center justify-center">
              <div className="relative">
                <Image
                  src={mainFeaturedItem.image}
                  alt={mainFeaturedItem.name}
                  width={500}
                  height={500}
                  className="rounded-full object-cover aspect-square shadow-2xl"
                  data-ai-hint={mainFeaturedItem.imageHint}
                />
                <div className="absolute -bottom-8 -right-8 bg-primary text-primary-foreground p-4 rounded-2xl shadow-lg w-48">
                  <h3 className="font-bold text-lg">{mainFeaturedItem.name}</h3>
                  <div className="flex justify-between items-center mt-1 text-sm">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-yellow-300 fill-yellow-300" />
                      <span>{mainFeaturedItem.rating}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{mainFeaturedItem.time}</span>
                    </div>
                  </div>
                </div>
                {/* Decorative elements */}
                 <div className="absolute top-1/4 -right-10 w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                 <div className="absolute bottom-1/4 -left-12 w-4 h-4 bg-red-500/80 rounded-full animate-pulse delay-500"></div>
                 <div className="absolute top-1/2 -left-20 w-2 h-2 bg-green-500 rounded-full animate-pulse delay-1000"></div>

              </div>
            </div>
          </div>
        </div>
        
         {/* Carousel Section */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="relative">
                <div className="flex gap-6 overflow-x-auto pb-4 no-scrollbar">
                    {carouselItems.map((item, index) => (
                        <div key={index} className="flex-shrink-0 w-40 text-center bg-gray-50 rounded-3xl p-4 shadow-sm hover:shadow-xl transition-shadow cursor-pointer">
                            <Image src={item.image} alt={item.name} width={100} height={100} className="mx-auto rounded-full object-cover aspect-square -mt-12 mb-2" data-ai-hint={item.imageHint}/>
                            <h4 className="font-bold">{item.name}</h4>
                            <p className="text-primary font-semibold mt-1">${item.price.toFixed(2)}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>

      </main>
      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar {
            display: none;
        }
        .no-scrollbar {
            -ms-overflow-style: none;  /* IE and Edge */
            scrollbar-width: none;  /* Firefox */
        }
      `}</style>
    </div>
  );
}
