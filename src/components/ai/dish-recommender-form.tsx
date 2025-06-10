"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Loader2, Wand2, Lightbulb, Utensils } from "lucide-react";
import { recommendDishes, type RecommendDishesInput, type RecommendDishesOutput } from "@/ai/flows/recommend-dishes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const recommendationSchema = z.object({
  userPreferences: z.string().min(10, "Please describe your preferences in a bit more detail (min 10 characters).").max(500, "Preferences are too long (max 500 characters)."),
  orderHistory: z.string().min(10, "Please provide some order history (min 10 characters).").max(1000, "Order history is too long (max 1000 characters)."),
});

type RecommendationFormValues = z.infer<typeof recommendationSchema>;

export function DishRecommenderForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<string[] | null>(null);

  const form = useForm<RecommendationFormValues>({
    resolver: zodResolver(recommendationSchema),
    defaultValues: {
      userPreferences: "I love spicy food, especially Mexican and Thai. Not a big fan of seafood. Prefer vegetarian options if available.",
      orderHistory: "Last week: Chicken Pad Thai, Beef Tacos. Two weeks ago: Veggie Burrito Bowl, Spicy Green Curry with Tofu.",
    },
  });

  const onSubmit = async (values: RecommendationFormValues) => {
    setLoading(true);
    setError(null);
    setRecommendations(null);

    const input: RecommendDishesInput = {
      userPreferences: values.userPreferences,
      orderHistory: values.orderHistory,
    };

    try {
      const result: RecommendDishesOutput = await recommendDishes(input);
      setRecommendations(result.recommendedDishes);
    } catch (e: any) {
      console.error("Recommendation error:", e);
      setError(e.message || "Failed to get recommendations. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader>
        <CardTitle className="text-2xl font-headline flex items-center gap-2"><Lightbulb className="h-6 w-6 text-primary"/> Personalized Dish Recommendations</CardTitle>
        <CardDescription>Tell us your tastes, and our AI will suggest dishes you might love!</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="userPreferences"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Food Preferences</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g., I enjoy spicy Italian food, allergic to nuts, prefer vegetarian meals..."
                      className="resize-y min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="orderHistory"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Recent Order History (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g., Margherita Pizza, Chicken Alfredo, Caesar Salad..."
                      className="resize-y min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="mr-2 h-4 w-4" />
              )}
              Get Recommendations
            </Button>
          </form>
        </Form>

        {recommendations && recommendations.length > 0 && (
          <div className="mt-8">
            <Alert variant="default" className="bg-primary/10 border-primary/30">
              <Utensils className="h-5 w-5 text-primary" />
              <AlertTitle className="font-headline text-primary">Our AI Recommends:</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  {recommendations.map((dish, index) => (
                    <li key={index} className="text-foreground/80">{dish}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          </div>
        )}
        {recommendations && recommendations.length === 0 && !loading && (
           <Alert variant="default" className="mt-8">
              <Utensils className="h-4 w-4" />
              <AlertTitle>No specific recommendations found.</AlertTitle>
              <AlertDescription>
                We couldn't pinpoint specific dishes with the provided info. Try adjusting your preferences or history!
              </AlertDescription>
            </Alert>
        )}
      </CardContent>
    </Card>
  );
}
