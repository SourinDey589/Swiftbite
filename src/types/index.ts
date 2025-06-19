
export interface User {
  uid: string;
  email: string | null;
  displayName?: string | null;
  fullName?: string; // New field for full name
  phone?: string; // New field for phone number
  createdAt?: Date; // Added for storing user creation time
  isAdmin?: boolean; // For Part 2: Admin Role
  // Add other user properties as needed
}

export interface MenuItem {
  id: string; // Should be unique string id, not MongoDB ObjectId
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  restaurantId: string; // Refers to the parent Restaurant's string id
 'data-ai-hint'?: string;
}

export interface Restaurant {
  id: string; // Should be unique string id, not MongoDB ObjectId
  name: string;
  cuisine: string;
  rating: number; // Kept as number, but can be defaulted to 0 or made optional if creation doesn't require it
  deliveryTime: string; // e.g., "25-35 min"
  imageUrl: string;
  menu?: MenuItem[]; // Optional, as a new restaurant might not have a menu immediately
  address?: string; // Optional: for displaying restaurant location
 'data-ai-hint'?: string;
  latitude?: number; // For Google Maps
  longitude?: number; // For Google Maps
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export type OrderStatus = "pending" | "confirmed" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";

export const orderStatusList: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export interface OrderItem {
  menuItemId: string; // Refers to MenuItem's string id
  name: string;
  quantity: number;
  price: number; // Price at the time of order
}

export interface Order {
  id: string; // Should be unique string id, not MongoDB ObjectId
  userId: string;
  restaurantId: string; // Refers to Restaurant's string id
  restaurantName: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  orderDate: Date; // Should be a Date object after transformation
  updatedAt?: Date; // To track last status update or modification
  deliveryAddress: string; // For simplicity, a string. Could be an object.
  estimatedDeliveryTime?: string; // e.g., "4:30 PM - 4:45 PM"
}

export const foodCategories: string[] = [
  "Appetizers",
  "Soups",
  "Salads",
  "Burgers",
  "Sandwiches",
  "Pizza",
  "Pasta",
  "Seafood",
  "Steak & Chops",
  "Chicken",
  "Vegetarian",
  "Vegan",
  "Mexican",
  "Italian",
  "Chinese",
  "Japanese",
  "Indian",
  "Thai",
  "Mediterranean",
  "BBQ",
  "Desserts",
  "Drinks (Non-alcoholic)",
  "Breakfast",
  "Brunch",
  "Sides",
  "Kids Menu",
  "Specials",
];
