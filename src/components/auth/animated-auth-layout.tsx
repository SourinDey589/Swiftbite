
"use client";

import Image from "next/image";
import { ChefHat, Pizza, Croissant } from "lucide-react";
import type { ReactNode } from "react";

export function AnimatedAuthLayout({ children }: { children: ReactNode }) {
  return (
    // The main container must not use the 'container' class to allow full-width background
    <div className="relative min-h-[calc(100vh-4rem)] w-full overflow-hidden">
      <Image
        src="https://mir-s3-cdn-cf.behance.net/projects/404/24c2fe100927027.Y3JvcCw4NjIsNjc1LDE1MSww.jpg"
        alt="Kitchen background"
        layout="fill"
        objectFit="cover"
        className="z-0"
        priority
        data-ai-hint="food preparation"
      />
      <div className="absolute inset-0 bg-black/50 z-10" />

      {/* Floating Icons for ambiance */}
      <ChefHat className="absolute -left-4 -top-4 h-24 w-24 text-white/10 animate-[float_8s_ease-in-out_infinite]" style={{ animationDelay: '0s' }}/>
      <Pizza className="absolute -right-8 top-1/2 h-32 w-32 text-white/10 animate-[float_10s_ease-in-out_infinite]" style={{ animationDelay: '2s' }}/>
      <Croissant className="absolute bottom-4 left-1/4 h-20 w-20 text-white/10 animate-[float_12s_ease-in-out_infinite]" style={{ animationDelay: '4s' }}/>

      {/* This container centers the content (the form card) */}
      <div className="relative z-20 flex min-h-[calc(100vh-4rem)] items-center justify-center py-12 px-4">
        {children}
      </div>
    </div>
  );
}
