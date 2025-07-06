
"use client";

import Image from "next/image";
import type { Order, OrderStatus, User } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CheckCircle, Clock, CookingPot, Bike, Home, Package, UserCheck, User as UserIcon, Mail, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

interface OrderDetailsProps {
  order: Order;
  customer?: User | null;
}

const statusSteps: { status: OrderStatus; label: string; icon: React.ElementType }[] = [
  { status: "pending", label: "Order Placed", icon: Package },
  { status: "confirmed", label: "Order Confirmed", icon: CheckCircle },
  { status: "preparing", label: "Preparing Food", icon: CookingPot },
  { status: "ready_for_pickup", label: "Ready for Pickup", icon: Package },
  { status: "pending_agent_acceptance", label: "Agent Assigned", icon: UserCheck },
  { status: "out_for_delivery", label: "Out for Delivery", icon: Bike },
  { status: "delivered", label: "Delivered", icon: Home },
];

const getStatusProgress = (currentStatus: OrderStatus): number => {
  const currentIndex = statusSteps.findIndex(step => step.status === currentStatus);
  if (currentStatus === "cancelled") return 0;
  if (currentIndex === -1) return 0;
  if (currentStatus === "delivered") return 100;
  return ((currentIndex + 1) / statusSteps.filter(s => s.status !== 'cancelled').length) * 100;
};

export function OrderDetailsDisplay({ order, customer }: OrderDetailsProps) {
  const currentStatusIndex = statusSteps.findIndex(step => step.status === order.status);

  return (
    <div className="grid md:grid-cols-3 gap-8">
      <div className="md:col-span-2">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-headline">Order #{order.id}</CardTitle>
            <CardDescription>
              Placed on {format(new Date(order.orderDate), "MMMM d, yyyy 'at' h:mm a")} from <span className="font-semibold text-primary">{order.restaurantName}</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-2">Items Ordered</h3>
              <ul className="space-y-3">
                {order.items.map((item) => (
                  <li key={item.menuItemId} className="flex justify-between items-center pb-2 border-b last:border-b-0">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">Quantity: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium">${(item.price * item.quantity).toFixed(2)}</p>
                  </li>
                ))}
              </ul>
            </div>
            <Separator className="my-6" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
               <div>
                <h4 className="font-semibold mb-1">Pickup Address</h4>
                <p className="text-muted-foreground">{order.restaurantAddress || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold mb-1">Delivery Address</h4>
                <p className="text-muted-foreground">{order.deliveryAddress}</p>
              </div>
              <div>
                <h4 className="font-semibold mb-1">Total Amount</h4>
                <p className="text-muted-foreground text-lg font-bold text-primary">${order.totalAmount.toFixed(2)}</p>
              </div>
              {order.agentName && (
                 <div>
                    <h4 className="font-semibold mb-1">Delivery Agent</h4>
                    <p className="text-muted-foreground flex items-center gap-1">
                        <UserCheck className="h-4 w-4 text-primary" /> {order.agentName}
                    </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="md:col-span-1 space-y-8">
        <Card className="shadow-lg sticky top-24">
          <CardHeader>
            <CardTitle className="text-xl font-headline">Order Status</CardTitle>
            <Badge variant={order.status === 'cancelled' ? 'destructive' : 'secondary'} className="w-fit mt-1 capitalize">
                {order.status.replace(/_/g, ' ')}
            </Badge>
          </CardHeader>
          <CardContent>
            {order.status === "cancelled" ? (
              <Alert variant="destructive">
                <Clock className="h-4 w-4" />
                <AlertTitle>Order Cancelled</AlertTitle>
                <AlertDescription>
                  This order has been cancelled. If you have any questions, please contact support.
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <Progress value={getStatusProgress(order.status)} className="w-full mb-4 h-3" />
                <div className="space-y-4">
                  {statusSteps.filter(s => s.status !== 'cancelled' && s.status !== 'pending_agent_acceptance').map((step, index) => {
                    const isActive = currentStatusIndex >= index;
                    const isCurrent = currentStatusIndex === index;
                    
                    if (order.status === 'pending_agent_acceptance' && step.status === 'confirmed') return null;

                    return (
                      <div key={step.status} className={`flex items-center gap-3 ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                        <div className={`p-2 rounded-full border-2 ${isActive ? 'bg-primary/10 border-primary' : 'border-border'}`}>
                          <step.icon className={`h-5 w-5 ${isActive ? 'text-primary' : ''}`} />
                        </div>
                        <div>
                            <p className={`font-medium ${isActive ? 'text-foreground' : ''}`}>{step.label}</p>
                            {isCurrent && order.estimatedDeliveryTime && step.status === "out_for_delivery" && (
                                <p className="text-xs text-muted-foreground">ETA: {order.estimatedDeliveryTime}</p>
                            )}
                             {isCurrent && order.agentName && (step.status === "preparing" || step.status === "out_for_delivery") && (
                                <p className="text-xs text-muted-foreground">Agent: {order.agentName}</p>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {order.status === "delivered" && (
                    <Alert variant="default" className="mt-6 bg-green-50 border-green-300 text-green-700">
                        <CheckCircle className="h-5 w-5 text-green-600" />
                        <AlertTitle className="text-green-700">Delivered!</AlertTitle>
                        <AlertDescription className="text-green-600">
                        Your order has been successfully delivered. Enjoy your meal!
                        </AlertDescription>
                    </Alert>
                )}
              </>
            )}
          </CardContent>
        </Card>
        
        {customer && (
            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="text-xl font-headline flex items-center gap-2">
                        <UserIcon className="h-5 w-5 text-primary" />
                        Customer Details
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <div className="flex items-center gap-3">
                        <UserIcon className="h-4 w-4 text-muted-foreground" />
                        <span>{customer.fullName || 'N/A'}</span>
                    </div>
                     <div className="flex items-center gap-3">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span>{customer.email || 'N/A'}</span>
                    </div>
                     <div className="flex items-center gap-3">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{customer.phone || 'N/A'}</span>
                    </div>
                </CardContent>
            </Card>
        )}
      </div>
    </div>
  );
}
