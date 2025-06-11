import { getOrderById } from "@/data/db"; // Updated import
import { OrderDetailsDisplay } from "@/components/orders/order-details";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface OrderPageParams {
  params: {
    orderId: string;
  };
}

// This page is a Server Component
export default async function OrderPage({ params }: OrderPageParams) {
  const order = await getOrderById(params.orderId);

  if (!order) {
    // TODO: Check if user is authenticated and if this order belongs to them.
    // For now, we assume public access or data source handles this.
    return (
      <div className="container py-12 text-center">
        <Alert variant="destructive" className="max-w-md mx-auto">
          <PackageSearch className="h-4 w-4" />
          <AlertTitle>Order Not Found</AlertTitle>
          <AlertDescription>
            Sorry, we couldn't find an order with that ID. It might have been an error or the order doesn't exist.
          </AlertDescription>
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
        <p className="text-lg text-muted-foreground mt-2">Track your delicious meal every step of the way!</p>
      </header>
      <OrderDetailsDisplay order={order} />
    </div>
  );
}
