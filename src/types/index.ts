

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
  
  // New Agent Rating Fields
  rating?: number; // Average agent rating
  reviewCount?: number;
}

export interface Address {
  id: string;
  userId: string;
  label: string; // e.g., "Home", "Work"
  recipientName: string;
  recipientPhone: string;
  address: string;
  city: string;
  postalCode: string;
  createdAt: Date;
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
  
  // New review count field
  reviewCount?: number;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  reviewCount?: number; // Add review count
  deliveryTime: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  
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
  
  // New review tracking field
  hasBeenReviewed?: boolean;
  
  // To securely attach customer data for authorized viewers
  customer?: User | null;

  // New fields for "order for someone else"
  recipientName?: string;
  recipientPhone?: string;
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
  latitude?: number | null;
  longitude?: number | null;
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

// New type for Agent partnership applications
export interface AgentApplication {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  emergencyContact: string;
  vehicleType: string;
  vehicleRegistration: string;
  drivingLicenseNumber: string;
  governmentIdType: string;
  idProof: string;
  licenseProof: string;
  insuranceProof: string;
  bankName: string;
  bankAccountNumber: string;
  bankIfscCode: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt?: Date;
}


// New Types for the Review System
export interface ItemReview {
  menuItemId: string;
  rating: number;
}

export interface Review {
    id: string;
    orderId: string;
    userId: string;
    userName: string;
    restaurantId: string;
    agentId?: string | null;
    createdAt: Date;

    // Restaurant review
    restaurantRating: number;
    reviewText?: string;
    reviewImageUrl?: string;

    // Item-specific reviews
    itemReviews: ItemReview[];

    // Agent review
    agentRating?: number; // Overall agent rating

    // Status
    isModerated?: boolean;
    isVisible?: boolean;
    response?: string;
    responseAt?: Date;
}


// Schema for AI-generated menu items
export const GeneratedMenuItemSchema = z.object({
  name: z.string(),
  description: z.string(),
  price: z.number().describe("A realistic price for the dish in USD. E.g., 8.99."),
  category: z.enum(foodCategories as [string, ...string[]]).describe("A suitable category for the dish from the provided list."),
  imageUrl: z.string().url(),
  'data-ai-hint': z.string(),
  isVegetarian: z.boolean().describe("Whether the dish is vegetarian."),
  rating: z.number().min(3.5).max(5).describe("A plausible high rating between 3.5 and 5."),
  portionSize: z.string(),
  flavorProfile: z.string(),
});

// Types for the new on-the-fly dish generation flow
export const GenerateAndAddDishInputSchema = z.object({
  dishName: z.string().describe('The name of the dish the user searched for.'),
});
export type GenerateAndAddDishInput = z.infer<typeof GenerateAndAddDishInputSchema>;

export const GenerateAndAddDishOutputSchema = z.object({
  createdDish: GeneratedMenuItemSchema.extend({
      id: z.string(),
      restaurantId: z.string(),
  }).nullable(),
});
export type GenerateAndAddDishOutput = z.infer<typeof GenerateAndAddDishOutputSchema>;
