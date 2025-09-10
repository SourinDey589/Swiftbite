
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { foodCategories } from '@/types';
import { placeholderCategories } from '@/lib/placeholder-data';
import { ArrowRight } from 'lucide-react';

export default function BrowseCategoriesPage() {
  
  const categoriesToDisplay = placeholderCategories.filter(pc => 
    foodCategories.map(fc => fc.toLowerCase()).includes(pc.name.toLowerCase())
  );

  return (
    <div className="container py-8">
      <header className="mb-12 text-center">
        <h1 className="text-4xl md:text-5xl font-bold font-headline text-primary">Browse by Category</h1>
        <p className="text-lg md:text-xl text-muted-foreground mt-2 max-w-2xl mx-auto">
          Craving something specific? Find all your favorite dishes, from pizza to pad thai, all in one place.
        </p>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
        {categoriesToDisplay.map((category) => (
          <Link href={`/categories/${encodeURIComponent(category.name)}`} key={category.name} className="group block">
            <Card className="overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-0">
              <div className="relative aspect-square">
                <Image
                  src={category.imageUrl}
                  alt={category.name}
                  layout="fill"
                  objectFit="cover"
                  className="group-hover:scale-105 transition-transform duration-300"
                  data-ai-hint={category.aiHint}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              </div>
              <CardHeader className="absolute bottom-0 left-0 p-3 md:p-4">
                <CardTitle className="text-base md:text-lg font-semibold text-white drop-shadow-md flex items-center gap-1">
                    {category.name}
                    <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0" />
                </CardTitle>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
