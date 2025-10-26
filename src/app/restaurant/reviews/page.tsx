
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter, useSearchParams } from "next/navigation";
import { getRestaurantById, getReviewsForRestaurant } from "@/data/db";
import type { Restaurant, Review } from "@/types";
import { Loader2, ShieldAlert, Star, MessageSquare, ArrowLeft, UserCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { format, formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ReviewResponseForm } from "@/components/reviews/review-response-form";


const StarRatingDisplay = ({ rating }: { rating: number }) => (
    <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
            <Star key={i} className={`h-4 w-4 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
        ))}
    </div>
);


export default function RestaurantReviewsPage() {
  const { user, isLoggedIn, loading: authLoading, isRestaurantOwner } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const restaurantId = searchParams.get('restaurantId');
  const { toast } = useToast();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [isRespondDialogOpen, setIsRespondDialogOpen] = useState(false);
  
  const fetchData = async () => {
      if (user && isRestaurantOwner && restaurantId) {
        setLoadingData(true);
        try {
          const [fetchedRestaurant, fetchedReviews] = await Promise.all([
            getRestaurantById(restaurantId),
            getReviewsForRestaurant(restaurantId)
          ]);

          if (fetchedRestaurant && fetchedRestaurant.ownerId === user.uid) {
            setRestaurant(fetchedRestaurant);
            setReviews(fetchedReviews);
          } else {
            toast({ title: "Access Denied", description: "You do not own this restaurant.", variant: "destructive" });
            router.push("/restaurant/dashboard");
          }
        } catch (error: any) {
          toast({ title: "Failed to load data", description: error.message, variant: "destructive" });
        } finally {
          setLoadingData(false);
        }
      }
  }

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn || !isRestaurantOwner) {
        router.replace("/login?redirect=/restaurant/reviews");
      }
    }
  }, [authLoading, isLoggedIn, isRestaurantOwner, router]);

  useEffect(() => {
    if (user && isRestaurantOwner && restaurantId) {
      fetchData();
    } else if (isRestaurantOwner && !restaurantId) {
       toast({ title: "No Restaurant Selected", description: "Could not identify the restaurant.", variant: "destructive" });
       router.push("/restaurant/dashboard");
    }
  }, [user, isRestaurantOwner, restaurantId, toast, router]);
  
  const handleResponseSubmitted = () => {
    setIsRespondDialogOpen(false);
    setSelectedReview(null);
    toast({ title: "Response Submitted!", description: "Your response has been posted." });
    fetchData(); // Refresh the reviews to show the new response
  }

  if (loadingData || authLoading) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Reviews...</p>
      </div>
    );
  }

  if (!isRestaurantOwner) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <Button variant="outline" onClick={() => router.push(`/restaurant/dashboard?restaurantId=${restaurantId}`)} className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-headline flex items-center gap-3">
            <MessageSquare className="h-8 w-8 text-primary" />
            Reviews for {restaurant?.name}
          </CardTitle>
          <CardDescription>
            See what your customers are saying. You have {reviews.length} total reviews.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {reviews.length > 0 ? (
            <div className="space-y-6">
              {reviews.map(review => (
                <Card key={review.id} className="shadow-sm">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2"><UserCircle className="h-5 w-5" />{review.userName}</CardTitle>
                            <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(review.createdAt))} ago</p>
                        </div>
                        <StarRatingDisplay rating={review.restaurantRating} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {review.reviewText ? (
                        <p className="italic text-muted-foreground">"{review.reviewText}"</p>
                    ) : (
                        <p className="italic text-muted-foreground/60">No comment left.</p>
                    )}
                  </CardContent>
                  <CardFooter className="flex flex-col items-start gap-4 p-4">
                     {review.response ? (
                        <div className="bg-muted/50 p-4 rounded-lg w-full">
                            <p className="font-semibold text-sm text-primary">Your Response:</p>
                             <p className="text-sm text-muted-foreground italic">"{review.response}"</p>
                        </div>
                    ) : (
                        <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => {
                                setSelectedReview(review);
                                setIsRespondDialogOpen(true);
                            }}
                        >
                            <Send className="mr-2 h-4 w-4" /> Respond to this review
                        </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <p className="text-muted-foreground">You don't have any reviews yet.</p>
            </div>
          )}
        </CardContent>
      </Card>
      
      <Dialog open={isRespondDialogOpen} onOpenChange={setIsRespondDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Respond to Review</DialogTitle>
              <DialogDescription>
                Your response will be publicly visible under the customer's review.
              </DialogDescription>
            </DialogHeader>
            {selectedReview && (
              <ReviewResponseForm 
                review={selectedReview} 
                onResponseSubmitted={handleResponseSubmitted} 
              />
            )}
          </DialogContent>
      </Dialog>
    </div>
  );
}
