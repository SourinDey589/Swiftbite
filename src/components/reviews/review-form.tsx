
"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { Order, Review } from "@/types";
import { useAuth } from "@/hooks/use-auth";
import { submitReview } from "@/data/db";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Loader2, Send, Image as ImageIcon } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "../ui/input";
import { Separator } from "../ui/separator";
import { useFirestore } from "@/firebase";

const reviewSchema = z.object({
  restaurantRating: z.number().min(1, "Restaurant rating is required."),
  reviewText: z.string().optional(),
  reviewImageUrl: z.string().url().optional().or(z.literal('')),
  itemReviews: z.array(z.object({
    menuItemId: z.string(),
    name: z.string(),
    rating: z.number().min(0), // Allow 0 rating for items
  })),
  agentRating: z.number().min(0).optional(), // Allow 0 rating for agent
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

interface ReviewFormProps {
  order: Order;
  onReviewSubmitted: () => void;
}

const StarRatingInput = ({ value, onChange }: { value: number; onChange: (value: number) => void }) => {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[...Array(5)].map((_, index) => {
        const ratingValue = index + 1;
        return (
          <button
            type="button"
            key={ratingValue}
            onClick={() => onChange(ratingValue)}
            onMouseEnter={() => setHover(ratingValue)}
            onMouseLeave={() => setHover(0)}
            className="p-0 bg-transparent border-none"
          >
            <Star
              className={`h-7 w-7 cursor-pointer transition-colors ${
                ratingValue <= (hover || value) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};

export function ReviewForm({ order, onReviewSubmitted }: ReviewFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const firestore = useFirestore();
  const [loading, setLoading] = useState(false);

  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      restaurantRating: 0,
      reviewText: "",
      reviewImageUrl: "",
      itemReviews: order.items.map(item => ({
        menuItemId: item.menuItemId,
        name: item.name,
        rating: 0,
      })),
      agentRating: order.agentId ? 0 : undefined,
    },
  });

  const { fields } = useFieldArray({
    control: form.control,
    name: "itemReviews",
  });

  const onSubmit = async (values: ReviewFormValues) => {
    if (!user || !firestore) {
      toast({ title: "You must be logged in to submit a review.", variant: "destructive" });
      return;
    }
    setLoading(true);

    const reviewData: Omit<Review, 'id' | 'createdAt'> = {
      orderId: order.id,
      userId: user.uid,
      userName: user.fullName || user.email || 'Anonymous',
      restaurantId: order.restaurantId,
      agentId: order.agentId,
      restaurantRating: values.restaurantRating,
      reviewText: values.reviewText,
      reviewImageUrl: values.reviewImageUrl,
      // Filter out items that were not rated (rating is 0)
      itemReviews: values.itemReviews.filter(ir => ir.rating > 0).map(ir => ({ menuItemId: ir.menuItemId, rating: ir.rating })),
      agentRating: values.agentRating && values.agentRating > 0 ? values.agentRating : undefined,
    };

    try {
      await submitReview(firestore, reviewData);
      toast({
        title: "Review Submitted!",
        description: "Thank you for your valuable feedback.",
      });
      onReviewSubmitted();
    } catch (error: any) {
      console.error("Failed to submit review:", error);
      toast({
        title: "Submission Failed",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        
        {/* Restaurant Rating */}
        <FormField
          control={form.control}
          name="restaurantRating"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-lg font-semibold">Rate Your Experience with {order.restaurantName}</FormLabel>
              <FormControl>
                <StarRatingInput value={field.value} onChange={field.onChange} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Item-specific Ratings */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Rate Individual Items (Optional)</h3>
          <div className="space-y-4">
            {fields.map((field, index) => (
              <FormField
                key={field.id}
                control={form.control}
                name={`itemReviews.${index}.rating`}
                render={({ field: itemField }) => (
                  <FormItem className="flex items-center justify-between">
                    <FormLabel>{field.name}</FormLabel>
                    <FormControl>
                      <StarRatingInput value={itemField.value} onChange={itemField.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            ))}
          </div>
        </div>

        <Separator />

        {/* Agent Rating */}
        {order.agentId && (
          <FormField
            control={form.control}
            name="agentRating"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-lg font-semibold">Rate Your Delivery by {order.agentName} (Optional)</FormLabel>
                <FormControl>
                  <StarRatingInput value={field.value || 0} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        
        {/* Review Text */}
        <FormField
          control={form.control}
          name="reviewText"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-lg font-semibold">Share More Details (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="What did you like or dislike? Was the food good? Was the packaging good?"
                  className="resize-y"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Image Upload */}
        <FormField
          control={form.control}
          name="reviewImageUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="flex items-center gap-2"><ImageIcon className="h-5 w-5" /> Upload a Photo (Optional URL)</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com/your-food-photo.jpg" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <Button type="submit" className="w-full" disabled={loading} size="lg">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          Submit Review
        </Button>
      </form>
    </Form>
  );
}
