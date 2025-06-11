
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save } from "lucide-react";
import type { Restaurant } from "@/types";

const restaurantFormSchema = z.object({
  name: z.string().min(2, "Restaurant name must be at least 2 characters.").max(100),
  cuisine: z.string().min(2, "Cuisine type must be at least 2 characters.").max(50),
  deliveryTime: z.string().regex(/^\d{1,2}-\d{1,2} min$/, "Invalid format (e.g., 25-35 min)."),
  address: z.string().min(5, "Address must be at least 5 characters.").max(200),
  imageUrl: z.string().url({ message: "Please enter a valid URL for the image." }).or(z.literal("")),
  'data-ai-hint': z.string().max(50, "AI hint is too long.").optional(),
});

type RestaurantFormValues = z.infer<typeof restaurantFormSchema>;

interface RestaurantFormProps {
  onSubmit: (values: RestaurantFormValues) => Promise<void>;
  isSubmitting: boolean;
  defaultValues?: Partial<Restaurant>; // For editing
}

export function RestaurantForm({ onSubmit, isSubmitting, defaultValues }: RestaurantFormProps) {
  const form = useForm<RestaurantFormValues>({
    resolver: zodResolver(restaurantFormSchema),
    defaultValues: {
      name: defaultValues?.name || "",
      cuisine: defaultValues?.cuisine || "",
      deliveryTime: defaultValues?.deliveryTime || "",
      address: defaultValues?.address || "",
      imageUrl: defaultValues?.imageUrl || "",
      'data-ai-hint': defaultValues?.['data-ai-hint'] || "",
    },
  });

  const handleSubmit = async (values: RestaurantFormValues) => {
    const dataToSubmit = {
      ...values,
      imageUrl: values.imageUrl || `https://placehold.co/600x400.png`, // Default placeholder
      'data-ai-hint': values['data-ai-hint'] || `${values.cuisine.toLowerCase().split(' ')[0] || 'restaurant'} food`, // Default AI hint
    };
    await onSubmit(dataToSubmit);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Restaurant Name</FormLabel>
              <FormControl>
                <Input placeholder="Luigi's Pizzeria" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="cuisine"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cuisine Type</FormLabel>
              <FormControl>
                <Input placeholder="Italian" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="deliveryTime"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Delivery Time</FormLabel>
              <FormControl>
                <Input placeholder="25-35 min" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Textarea placeholder="123 Pizza Lane, Flavor Town" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="imageUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Image URL (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com/image.png" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
         <FormField
          control={form.control}
          name="data-ai-hint"
          render={({ field }) => (
            <FormItem>
              <FormLabel>AI Image Hint (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g., italian pizza" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          {defaultValues ? "Save Changes" : "Add Restaurant"}
        </Button>
      </form>
    </Form>
  );
}
