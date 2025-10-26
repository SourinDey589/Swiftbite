
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { Review } from "@/types";
import { useAuth } from "@/hooks/use-auth";
import { addReviewResponse } from "@/data/db";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Send } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";

const responseSchema = z.object({
  responseText: z.string().min(10, "Response must be at least 10 characters long.").max(500, "Response must be 500 characters or less."),
});

type ResponseFormValues = z.infer<typeof responseSchema>;

interface ReviewResponseFormProps {
  review: Review;
  onResponseSubmitted: () => void;
}

export function ReviewResponseForm({ review, onResponseSubmitted }: ReviewResponseFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const form = useForm<ResponseFormValues>({
    resolver: zodResolver(responseSchema),
    defaultValues: {
      responseText: "",
    },
  });

  const onSubmit = async (values: ResponseFormValues) => {
    if (!user || !review.id) {
      toast({ title: "Authentication or Review ID missing.", variant: "destructive" });
      return;
    }
    setLoading(true);

    try {
      await addReviewResponse(review.id, values.responseText);
      onResponseSubmitted();
    } catch (error: any) {
      console.error("Failed to submit response:", error);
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
    <div>
        <Card className="mb-4 border-dashed">
            <CardHeader>
                <CardTitle className="text-sm font-medium">Original Review by {review.userName}</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground italic">"{review.reviewText || 'No comment provided.'}"</p>
            </CardContent>
        </Card>
        <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
            control={form.control}
            name="responseText"
            render={({ field }) => (
                <FormItem>
                <FormLabel className="font-semibold">Your Response</FormLabel>
                <FormControl>
                    <Textarea
                    placeholder="Thank you for your feedback! We're glad you enjoyed..."
                    className="resize-y"
                    rows={5}
                    {...field}
                    />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
            
            <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Submit Response
            </Button>
        </form>
        </Form>
    </div>
  );
}
