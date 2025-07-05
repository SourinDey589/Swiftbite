
export type UserRole = 'customer' | 'admin' | 'agent';
export type AgentAvailabilityStatus = 'available' | 'on_delivery' | 'offline';

export interface User {
  uid: string; // Firebase Auth UID, used as document ID
  customId?: string; // New human-readable ID
  email: string | null;
  displayName?: string | null;
  fullName?: string;
  phone?: string;
  createdAt?: Date;
  role: UserRole;
  availabilityStatus?: AgentAvailabilityStatus; // Primarily for agents
  
  // Earnings and delivery tracking for agents
  deliveriesCompleted?: number;
  totalEarnings?: number;
  pendingPayout?: number;
  lastPayoutDate?: Date | null;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  restaurantId: string;
 'data-ai-hint'?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  deliveryTime: string;
  imageUrl: string;
  menu?: MenuItem[];
  address?: string;
 'data-ai-hint'?: string;
  latitude?: number;
  longitude?: number;
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export type OrderStatus = "pending" | "pending_agent_acceptance" | "confirmed" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";

export const orderStatusList: OrderStatus[] = [
  "pending",
  "pending_agent_acceptance",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  price: number;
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
  updatedAt?: Date;
  deliveryAddress: string;
  estimatedDeliveryTime?: string;
  agentId?: string | null; // ID of the assigned delivery agent
  agentName?: string | null; // Name of the assigned delivery agent (denormalized for display)
  
  // Earnings related fields
  deliveryFeeForAgent?: number;
  earningsCalculated?: boolean; // To prevent double-counting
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

export const userRolesList: UserRole[] = ['customer', 'agent', 'admin'];
export const agentAvailabilityStatusList: AgentAvailabilityStatus[] = ['available', 'on_delivery', 'offline'];
