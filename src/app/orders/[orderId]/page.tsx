
"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getReviewForOrder, getUserDocument } from '@/data/db';
import type { Review, User } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { useOrder } from '@/hooks/use-order';
import { useToast } from '@/hooks/use-toast';
import { OrderDetailsDisplay } from '@/components/orders/order-details';
import { ReviewForm } from '@/components/reviews/review-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Loader2, PackageSearch, MessageSquare, Star } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function OrderPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoggedIn, loading: authLoading, isAdmin } = useAuth();
  const { toast } = useToast();
  
  const orderId = params.orderId as string;
  const { order, loading: orderLoading, error: orderError } = useOrder(orderId);

  const [customer, setCustomer] = useState<User | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [hasBeenReviewed, setHasBeenReviewed] = useState(false);
  const [loadingReview, setLoadingReview] = useState(true);

  // Effect for authentication and initial checks
  useEffect(() => {
    if (authLoading) return;

    if (!isLoggedIn) {
      toast({
        title: 'Authentication required',
        description: 'Please log in to view your order details.',
        variant: 'destructive',
      });
      router.replace(`/login?redirect=/orders/${orderId}`);
    }
  }, [orderId, isLoggedIn, authLoading, router, toast]);
  
  const fetchAssociatedData = async () => {
      if (!order) return;
      setLoadingReview(true);
      try {
        // Fetch review only if the order has been marked as reviewed.
        if (order.hasBeenReviewed) {
            const fetchedReview = await getReviewForOrder(orderId);
            setReview(fetchedReview);
            setHasBeenReviewed(!!fetchedReview);
        } else {
            setHasBeenReviewed(false);
            setReview(null);
        }
        
        // If user is admin, fetch the customer details for display
        if (isAdmin && order.userId) {
          const fetchedCustomer = await getUserDocument(order.userId);
          setCustomer(fetchedCustomer);
        }

      } catch (err) {
        console.error("Failed to fetch associated order data (review/customer):", err);
        // Display toast but don't block the UI for this non-critical error
        toast({ title: "Could not load review details", variant: "destructive" });
      } finally {
        setLoadingReview(false);
      }
  }

  // Effect to fetch review and customer data once the order is loaded
  useEffect(() => {
    if (order) {
      fetchAssociatedData();
    }
  }, [order, isAdmin, orderId]);

  const handleReviewSubmitted = () => {
    // Re-fetch data to show the submitted review and hide the form
    fetchAssociatedData();
  };

  const isLoading = orderLoading || authLoading || (isLoggedIn && loadingReview);

  if (isLoading) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Order Details...</p>
      </div>
    );
  }

  if (orderError || !order) {
    return (
      <div className="container py-12 text-center">
        <Alert variant="destructive" className="max-w-md mx-auto">
          <PackageSearch className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{orderError || "Order not found."}</AlertDescription>
        </Alert>
        <Button asChild className="mt-6">
          <Link href="/my-orders">View My Orders</Link>
        </Button>
      </div>
    );
  }
  
  const canLeaveReview = order.status === 'delivered' && user?.uid === order.userId;

  return (
    <div className="container py-8 space-y-8">
      <header className="text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">Order Details</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Track your delicious meal every step of the way!
        </p>
      </header>
      
      <OrderDetailsDisplay order={order} customer={isAdmin ? customer : null} />

      {canLeaveReview && !hasBeenReviewed && (
        <Card className="shadow-lg animate-fade-in-up">
            <CardHeader>
                <CardTitle className="text-2xl font-headline flex items-center gap-2">
                    <Star className="h-6 w-6 text-primary"/> Leave a Review
                </CardTitle>
            </CardHeader>
            <CardContent>
                <ReviewForm order={order} onReviewSubmitted={handleReviewSubmitted} />
            </CardContent>
        </Card>
      )}

      {hasBeenReviewed && review && (
        <Card className="shadow-lg bg-primary/5 border-primary/20">
             <CardHeader>
                <CardTitle className="text-2xl font-headline flex items-center gap-2">
                    <MessageSquare className="h-6 w-6 text-primary"/> Your Review
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <div>
                        <h4 className="font-semibold">Restaurant Rating</h4>
                        <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                                <Star key={i} className={`h-5 w-5 ${i < review.restaurantRating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                            ))}
                        </div>
                    </div>
                    {review.reviewText && (
                        <div>
                            <h4 className="font-semibold">Your Feedback</h4>
                            <p className="text-muted-foreground italic">"{review.reviewText}"</p>
                        </div>
                    )}
                    {review.agentId && review.agentRating && (
                         <div>
                            <h4 className="font-semibold">Delivery Agent Rating</h4>
                             <div className="flex items-center gap-1">
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} className={`h-5 w-5 ${i < review.agentRating! ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
      )}

    </div>
  );
}
