
import type { Restaurant, Order, MenuItem } from '@/types';
import { firestore, Timestamp } from '@/lib/firebase-config';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  query,
  where,
  orderBy,
  DocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';

// Helper to transform Firestore document, converting Timestamp to Date.
const transformDocument = <T extends { id: string }>(docSnap: DocumentSnapshot<DocumentData>): T | null => {
  if (!docSnap.exists()) return null;
  const data = docSnap.data();
  if (!data) return null;

  // Convert Firestore Timestamps to JS Dates
  Object.keys(data).forEach(key => {
    if (data[key] instanceof Timestamp) {
      data[key] = (data[key] as Timestamp).toDate();
    }
    // Check for nested Timestamps in arrays (e.g., order items if they had dates)
    // For current structure, primarily orderDate needs conversion.
    // If menu items or other nested objects could have Timestamps, expand this.
  });

  return { ...data, id: docSnap.id } as T;
};

const transformDocuments = <T extends { id: string }>(docSnaps: DocumentSnapshot<DocumentData>[]): T[] => {
  return docSnaps.map(docSnap => transformDocument<T>(docSnap)).filter(doc => doc !== null) as T[];
};

export const getRestaurants = async (): Promise<Restaurant[]> => {
  const restaurantsCol = collection(firestore, 'restaurants');
  const restaurantSnapshot = await getDocs(restaurantsCol);
  return transformDocuments<Restaurant>(restaurantSnapshot.docs);
};

export const getRestaurantById = async (id: string): Promise<Restaurant | undefined> => {
  if (!id) {
    console.error("getRestaurantById: id is undefined or empty");
    return undefined;
  }
  const restaurantDocRef = doc(firestore, 'restaurants', id);
  const restaurantSnap = await getDoc(restaurantDocRef);
  const restaurant = transformDocument<Restaurant>(restaurantSnap);
  return restaurant || undefined; // Ensure undefined is returned if null
};

export const getOrdersByUserId = async (userId: string): Promise<Order[]> => {
  if (!userId) return [];
  const ordersCol = collection(firestore, 'orders');
  const q = query(ordersCol, where('userId', '==', userId), orderBy('orderDate', 'desc'));
  const orderSnapshot = await getDocs(q);
  return transformDocuments<Order>(orderSnapshot.docs);
};

export const getOrderById = async (orderId: string): Promise<Order | undefined> => {
  if (!orderId) {
    console.error("getOrderById: orderId is undefined or empty");
    return undefined;
  }
  const orderDocRef = doc(firestore, 'orders', orderId);
  const orderSnap = await getDoc(orderDocRef);
  const order = transformDocument<Order>(orderSnap);
  return order || undefined; // Ensure undefined is returned if null
};

export const createOrder = async (orderData: Omit<Order, 'id' | 'orderDate' | 'status'>): Promise<Order> => {
  const ordersCol = collection(firestore, 'orders');
  const newOrderData = {
    ...orderData,
    orderDate: Timestamp.fromDate(new Date()), // Use Firestore Timestamp for writing
    status: 'pending' as const, // Ensure status is of type OrderStatus
  };
  const docRef = await addDoc(ordersCol, newOrderData);
  
  // Fetch the newly created document to return it with the ID and converted dates
  const newOrderSnap = await getDoc(docRef);
  const createdOrder = transformDocument<Order>(newOrderSnap);
  if (!createdOrder) {
    throw new Error('Failed to create or retrieve order after adding to Firestore.');
  }
  return createdOrder;
};

// MenuItems are typically embedded within Restaurant documents in this structure.
// If MenuItems were a separate collection, you would add functions like:
// export const getMenuItemsByRestaurantId = async (restaurantId: string): Promise<MenuItem[]> => { ... }
