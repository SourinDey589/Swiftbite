
import Image from "next/image";
import Link from "next/link";
import { Star, Clock, Utensils } from "lucide-react";
import type { Restaurant } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface RestaurantPreviewCardProps {
  restaurant: Restaurant;
}

export function RestaurantPreviewCard({ restaurant }: RestaurantPreviewCardProps) {
  return (
    <Card className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 h-full flex flex-col">
      <CardHeader className="p-0 relative">
        <Link href={`/restaurants/${restaurant.id}`} aria-label={`View menu for ${restaurant.name}`}>
          <Image
            src={restaurant.logoUrl || "https://placehold.co/400x200.png"}
            alt={`Logo of ${restaurant.name}`}
            width={400}
            height={200}
            className="object-cover w-full h-48"
            data-ai-hint={restaurant['data-ai-hint'] || 'restaurant food'}
          />
        </Link>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <CardTitle className="text-xl font-headline mb-1">
          <Link href={`/restaurants/${restaurant.id}`} className="hover:text-primary transition-colors">
            {restaurant.name}
          </Link>
        </CardTitle>
        <CardDescription className="text-sm text-muted-foreground mb-2 flex items-center">
          <Utensils className="h-4 w-4 mr-1 text-primary" /> {restaurant.cuisine}
        </CardDescription>
        <div className="flex items-center gap-3 text-sm text-muted-foreground mb-3">
          <Badge variant="outline" className="flex items-center gap-1">
            <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" /> {restaurant.rating.toFixed(1)}
          </Badge>
          <span className="flex items-center gap-1">
            <Clock className="h-4 w-4" /> {restaurant.deliveryTime}
          </span>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button asChild className="w-full" variant="outline">
          <Link href={`/restaurants/${restaurant.id}`}>View Menu</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
