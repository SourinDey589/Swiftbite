
import { z } from 'zod';

export type UserRole = 'customer' | 'admin' | 'agent' | 'restaurant';
export type AgentAvailabilityStatus = 'available' | 'on_delivery' | 'offline';
export type VerificationStatus = 'pending' | 'approved' | 'rejected';


export interface User {
  uid: string; // Firebase Auth UID, used as document ID
  customId?: string; // New human-readable ID
  email: string | null;
  displayName?: string | null;
  fullName?: string;
  phone?: string;
  createdAt?: Date;
  role: UserRole;
  restaurantId?: string | null; // Added field for restaurant owners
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
  
  // New detailed fields
  isVegetarian: boolean;
  rating: number; // e.g., 4.5
  portionSize: string; // e.g., "Serves 1" or "250g"
  flavorProfile: string; // e.g., "Spicy", "Sweet", "Savory"
}

export type TableShape = 'rectangle' | 'square' | 'circle';
export const tableShapes: TableShape[] = ['rectangle', 'square', 'circle'];

export interface Table {
  id: string;
  name: string; // e.g., "T1", "Window Booth 1"
  capacity: number; // e.g., 4
  shape: TableShape;
}

// TableBooking schema and types moved here from create-booking-flow.ts
export const CreateBookingInputSchema = z.object({
  restaurantId: z.string(),
  userId: z.string(),
  tableId: z.string(),
  tableName: z.string(),
  bookingDate: z.string().datetime(), // Expecting ISO string from client
  numberOfGuests: z.number(),
});
export type CreateBookingInput = z.infer<typeof CreateBookingInputSchema>;

export const CreateBookingOutputSchema = z.object({
  id: z.string(),
  restaurantId: z.string(),
  userId: z.string(),
  tableId: z.string(),
  tableName: z.string(),
  numberOfGuests: z.number(),
  status: z.enum(['confirmed', 'cancelled', 'completed']),
  bookingDate: z.date(), // Will return a Date object
  createdAt: z.date(),
});
export type CreateBookingOutput = z.infer<typeof CreateBookingOutputSchema>;


export interface TableBooking {
  id: string;
  restaurantId: string;
  userId: string;
  tableId: string;
  tableName: string;
  bookingDate: Date;
  numberOfGuests: number;
  status: 'confirmed' | 'cancelled' | 'completed';
  createdAt: Date;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  deliveryTime: string;
  address: string;
  latitude?: number;
  longitude?: number;
  
  // New Fields
  contactPhone: string;
  contactEmail: string;
  logoUrl: string;
  bannerUrl: string;
  'data-ai-hint'?: string; // Can be derived from cuisine or name
  
  ownerId: string; // Firebase UID of the user with 'restaurant' role
  
  openingHours: string; // e.g., "09:00"
  closingHours: string; // e.g., "22:00"

  verificationStatus: VerificationStatus;
  isActive: boolean; // To quickly enable/disable the restaurant
  
  supportManagerId?: string;
  supportManagerName?: string;
  
  fssaiLicense?: string; // Optional
  aiMenuPrompt?: string;

  menu?: MenuItem[];
  tables?: Table[];
  
  createdAt?: Date;
  updatedAt?: Date;
}


export interface CartItem extends MenuItem {
  quantity: number;
}

export type OrderStatus = "pending" | "confirmed" | "preparing" | "ready_for_pickup" | "pending_agent_acceptance" | "out_for_delivery" | "delivered" | "cancelled";

export const orderStatusList: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "pending_agent_acceptance",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export const verificationStatusList: VerificationStatus[] = ['pending', 'approved', 'rejected'];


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
  ownerId: string; // The restaurant owner's UID for security rules
  restaurantName:string;
  restaurantAddress: string; // The pickup address for the agent
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  orderDate: Date;
  updatedAt?: Date;
  deliveryAddress: string; // The customer's delivery address
  estimatedDeliveryTime?: string;
  agentId?: string | null; // ID of the assigned delivery agent
  agentName?: string | null; // Name of the assigned delivery agent (denormalized for display)
  tableId?: string | null; // ID of the table for dine-in orders
  tableName?: string; // Denormalized for display in lists
  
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

export const userRolesList: UserRole[] = ['customer', 'agent', 'admin', 'restaurant'];
export const agentAvailabilityStatusList: AgentAvailabilityStatus[] = ['available', 'on_delivery', 'offline'];

// New type for restaurant partnership applications
export interface RestaurantApplication {
  id?: string;
  ownerName: string;
  restaurantName: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  address: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  cuisineType: string;
  logoUrl?: string;
  bannerUrl?: string;
  fssaiLicenseNumber: string;
  gstin?: string;
  pan?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt?: Date;
  assignedUserId?: string;
}
