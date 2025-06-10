import { DishRecommenderForm } from "@/components/ai/dish-recommender-form";

export default function RecommendationsPage() {
  return (
    <div className="container py-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">AI Dish Explorer</h1>
        <p className="text-lg text-muted-foreground mt-2">Let our smart assistant help you find your next favorite meal!</p>
      </header>
      <DishRecommenderForm />
    </div>
  );
}
