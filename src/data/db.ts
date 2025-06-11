import type { Restaurant, Order, MenuItem } from '@/types';
import { getDb } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

// Helper to transform MongoDB document, converting _id to id string.
// Also ensures the 'id' field is a string if it's an ObjectId.
const transformDocument = <T extends { id: string }>(doc: any): T | null => {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  if (_id) {
    return { ...rest, id: _id.toHexString() } as T;
  }
  // If there's an 'id' field that's an ObjectId, convert it.
  if (rest.id && typeof rest.id !== 'string' && rest.id instanceof ObjectId) {
    rest.id = rest.id.toHexString();
  }
  return rest as T;
};

const transformDocuments = <T extends { id: string }>(docs: any[]): T[] => {
  return docs.map(doc => transformDocument<T>(doc)).filter(doc => doc !== null) as T[];
};


export const getRestaurants = async (): Promise<Restaurant[]> => {
  const db = await getDb();
  // Documents in MongoDB should have a string 'id' field for querying if not using _id directly.
  // For this implementation, we assume querying by a string 'id' field.
  const restaurants = await db.collection('restaurants').find().toArray();
  return transformDocuments<Restaurant>(restaurants);
};

export const getRestaurantById = async (id: string): Promise<Restaurant | undefined> => {
  const db = await getDb();
  // Query by the string 'id' field.
  const restaurant = await db.collection('restaurants').findOne({ id: id });
  return transformDocument<Restaurant>(restaurant);
};

export const getOrdersByUserId = async (userId: string): Promise<Order[]> => {
  const db = await getDb();
  const orders = await db.collection('orders').find({ userId: userId }).sort({ orderDate: -1 }).toArray();
  return transformDocuments<Order>(orders);
};

export const getOrderById = async (orderId: string): Promise<Order | undefined> => {
  const db = await getDb();
  // Query by the string 'id' field.
  const order = await db.collection('orders').findOne({ id: orderId });
  return transformDocument<Order>(order);
};

export const createOrder = async (orderData: Omit<Order, 'id' | 'orderDate' | 'status'>): Promise<Order> => {
  const db = await getDb();
  const newOrderData: Omit<Order, 'id'> & { id?: string } = {
    ...orderData,
    // Generate a unique string ID, similar to mock but more robust if possible (e.g. UUID)
    // For now, keeping it simple to match mock data's potential string ID format.
    id: `order-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    orderDate: new Date(),
    status: 'pending',
  };

  // The 'as any' is to bypass strict type checking for insertion if Order type has non-optional id
  const result = await db.collection('orders').insertOne(newOrderData as any);
  
  // Retrieve the inserted document using the generated string 'id' to ensure it's returned in the expected format
  const createdOrder = await db.collection('orders').findOne({ id: newOrderData.id });
  
  if (!createdOrder) {
    // Fallback if findOne by custom id fails, try with insertedId from MongoDB
    const fallbackOrder = await db.collection('orders').findOne({ _id: result.insertedId });
    if (!fallbackOrder) throw new Error('Failed to create or retrieve order.');
    return transformDocument<Order>(fallbackOrder) as Order; // Ensure type cast is correct
  }
  
  return transformDocument<Order>(createdOrder) as Order; // Ensure type cast is correct
};

// Note: Functions for fetching MenuItems directly are not provided as they are embedded in Restaurants.
// If you need to manage MenuItems independently, you'd create a 'menuitems' collection
// and functions like getMenuItemById(id: string), getMenuItemsByRestaurantId(restaurantId: string).
