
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { foodCategories } from "@/types"; // Import predefined categories
import type { MenuItem } from "@/types";
import { useEffect } from "react";


export const menuItemFormSchema = z.object({
  name: z.string().min(2, "Item name must be at least 2 characters.").max(100),
  description: z.string().min(5, "Description must be at least 5 characters.").max(500),
  price: z.coerce.number().positive("Price must be a positive number."),
  category: z.string().min(1, "Please select a category."), // Ensure category is selected
  imageUrl: z.string().url({ message: "Please enter a valid URL for the image." }).or(z.literal("")),
  'data-ai-hint': z.string().max(50, "AI hint is too long.").optional(),
});

export type MenuItemFormValues = z.infer<typeof menuItemFormSchema>;

interface MenuItemFormProps {
  onSubmit: (values: MenuItemFormValues) => Promise<void>;
  isSubmitting: boolean;
  defaultValues?: Partial<MenuItemFormValues>; // For editing
  onClose: () => void; // To close dialog
  mode?: "add" | "edit";
}

export function MenuItemForm({ onSubmit, isSubmitting, defaultValues, onClose, mode = "add" }: MenuItemFormProps) {
  const form = useForm<MenuItemFormValues>({
    resolver: zodResolver(menuItemFormSchema),
    defaultValues: {
      name: defaultValues?.name || "",
      description: defaultValues?.description || "",
      price: defaultValues?.price || undefined, // Use undefined for number to avoid 0 prefill issue
      category: defaultValues?.category || "",
      imageUrl: defaultValues?.imageUrl || "",
      'data-ai-hint': defaultValues?.['data-ai-hint'] || "",
    },
  });

  // Reset form if defaultValues change (e.g., when opening edit dialog for different items)
  useEffect(() => {
    if (defaultValues) {
      form.reset({
        name: defaultValues.name || "",
        description: defaultValues.description || "",
        price: defaultValues.price || undefined,
        category: defaultValues.category || "",
        imageUrl: defaultValues.imageUrl || "",
        'data-ai-hint': defaultValues['data-ai-hint'] || "",
      });
    }
  }, [defaultValues, form]);

  const handleSubmit = async (values: MenuItemFormValues) => {
    const dataToSubmit = {
      ...values,
      imageUrl: values.imageUrl || `https://placehold.co/300x200.png`,
      'data-ai-hint': values['data-ai-hint'] || `${values.name.toLowerCase().split(' ').slice(0,2).join(' ') || 'food item'}`,
    };
    await onSubmit(dataToSubmit);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Item Name</FormLabel>
              <FormControl>
                <Input placeholder="Margherita Pizza" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea placeholder="Classic delight with fresh mozzarella and basil." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
            <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Price ($)</FormLabel>
                <FormControl>
                    <Input type="number" step="0.01" placeholder="12.99" {...field} />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {foodCategories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>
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
              <FormLabel>AI Image Hint (Optional, max 2 words)</FormLabel>
              <FormControl>
                <Input placeholder="e.g., margherita pizza" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <Save className="mr-2 h-4 w-4" />
            )}
            {mode === "edit" ? "Save Changes" : "Add Menu Item"}
            </Button>
        </div>
      </form>
    </Form>
  );
}
