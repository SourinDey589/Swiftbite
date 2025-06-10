export interface User {
  uid: string;
  email: string | null;
  displayName?: string | null;
  // Add other user properties as needed
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  restaurantId: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  deliveryTime: string; // e.g., "25-35 min"
  imageUrl: string;
  menu: MenuItem[];
  address?: string; // Optional: for displaying restaurant location
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export type OrderStatus = "pending" | "confirmed" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";

export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  price: number; // Price at the time of order
}

export interface Order {
  id: string;
  userId: string;
  restaurantId: string;
  restaurantName: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  orderDate: Date;
  deliveryAddress: string; // For simplicity, a string. Could be an object.
  estimatedDeliveryTime?: string; // e.g., "4:30 PM - 4:45 PM"
}
