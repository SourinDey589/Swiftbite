
"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getOrderById, getUserDocument } from '@/data/db';
import type { Order, User } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { OrderDetailsDisplay } from '@/components/orders/order-details';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Loader2, PackageSearch } from 'lucide-react';

export default function OrderPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoggedIn, loading: authLoading, isAdmin, isAgent } = useAuth();
  const { toast } = useToast();
  
  const orderId = params.orderId as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [customer, setCustomer] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return; // Wait for auth state to be resolved

    if (!isLoggedIn) {
      toast({
        title: 'Authentication required',
        description: 'Please log in to view your order details.',
        variant: 'destructive',
      });
      router.replace(`/login?redirect=/orders/${orderId}`);
      return;
    }

    if (orderId && user) {
      const fetchOrder = async () => {
        setLoading(true);
        setError(null);
        try {
          const fetchedOrder = await getOrderById(orderId);
          if (fetchedOrder) {
            // Client-side permission check
            const isOwner = fetchedOrder.userId === user.uid;
            const isAssignedAgent = fetchedOrder.agentId === user.uid;
            const isRestaurantOwner = fetchedOrder.ownerId === user.uid;

            if (!isOwner && !isAdmin && !isAssignedAgent && !isRestaurantOwner) {
                setError("You do not have permission to view this order.");
                setLoading(false);
                return;
            }

            setOrder(fetchedOrder);
            
            // For admins, agents, or restaurant owners, also fetch the customer's details.
            if (isAdmin || isAssignedAgent || isRestaurantOwner) {
                const fetchedCustomer = await getUserDocument(fetchedOrder.userId);
                if(fetchedCustomer) {
                    setCustomer(fetchedCustomer);
                }
            }

          } else {
            setError("Sorry, we couldn't find an order with that ID.");
          }
        } catch (err: any) {
          console.error("Failed to fetch order:", err);
          if (err.message.includes("permission-denied") || err.message.includes("insufficient permissions")) {
            setError("You do not have permission to view this order.");
          } else {
            setError("An error occurred while fetching the order details.");
          }
        } finally {
          setLoading(false);
        }
      };
      fetchOrder();
    }
  }, [orderId, user, isLoggedIn, authLoading, router, toast, isAdmin]);

  if (loading || authLoading) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading Order Details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container py-12 text-center">
        <Alert variant="destructive" className="max-w-md mx-auto">
          <PackageSearch className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error || "Order not found."}</AlertDescription>
        </Alert>
        <Button asChild className="mt-6">
          <Link href="/my-orders">View My Orders</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">Order Details</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Track your delicious meal every step of the way!
        </p>
      </header>
      <OrderDetailsDisplay order={order} customer={customer} />
    </div>
  );
}
