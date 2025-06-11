
import type { Restaurant, Order, MenuItem, User } from '@/types';
import { firestore, Timestamp } from '@/lib/firebase-config';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc, // Added for creating user document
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
  });

  return { ...data, id: docSnap.id } as T;
};

const transformDocuments = <T extends { id: string }>(docSnaps: DocumentSnapshot<DocumentData>[]): T[] => {
  return docSnaps.map(docSnap => transformDocument<T>(docSnap)).filter(doc => doc !== null) as T[];
};

export const getRestaurants = async (): Promise<Restaurant[]> => {
  if (firestore && firestore.app && firestore.app.options && firestore.app.options.projectId) {
    console.log('Firestore initialized with projectId:', firestore.app.options.projectId);
  } else {
    console.error('Firestore instance or its options are not available. Check Firebase initialization in src/lib/firebase-config.ts.');
    return [];
  }
  try {
    const restaurantsCol = collection(firestore, 'restaurants');
    console.log(`Fetching documents from 'restaurants' collection in project ${firestore.app.options.projectId}...`);
    const restaurantSnapshot = await getDocs(restaurantsCol);
    console.log(`Fetched ${restaurantSnapshot.docs.length} documents from 'restaurants' collection.`);
    if (restaurantSnapshot.docs.length === 0) {
      console.log("The 'restaurants' collection is empty or the query returned no documents. Please check your Firestore data (collection name must be 'restaurants') and security rules for this collection in the Firebase Console.");
    }
    return transformDocuments<Restaurant>(restaurantSnapshot.docs);
  } catch (error) {
    console.error("Error fetching restaurants:", error);
    // Potentially re-throw or return an empty array depending on how you want to handle this
    throw error; // Re-throwing will cause the Next.js error page if not caught upstream
  }
};

export const getRestaurantById = async (id: string): Promise<Restaurant | undefined> => {
  if (!id) {
    console.error("getRestaurantById: id is undefined or empty");
    return undefined;
  }
  const restaurantDocRef = doc(firestore, 'restaurants', id);
  const restaurantSnap = await getDoc(restaurantDocRef);
  const restaurant = transformDocument<Restaurant>(restaurantSnap);
  return restaurant || undefined;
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
  return order || undefined;
};

export const createOrder = async (orderData: Omit<Order, 'id' | 'orderDate' | 'status'>): Promise<Order> => {
  const ordersCol = collection(firestore, 'orders');
  const newOrderData = {
    ...orderData,
    orderDate: Timestamp.fromDate(new Date()),
    status: 'pending' as const,
  };
  const docRef = await addDoc(ordersCol, newOrderData);
  
  const newOrderSnap = await getDoc(docRef);
  const createdOrder = transformDocument<Order>(newOrderSnap);
  if (!createdOrder) {
    throw new Error('Failed to create or retrieve order after adding to Firestore.');
  }
  return createdOrder;
};

// Updated function to create a user document in Firestore
export const createUserDocument = async (userData: User): Promise<void> => {
  if (!userData.uid) {
    console.error("CreateUserDocument Error: User UID is missing in userData.");
    throw new Error("User UID is required to create user document.");
  }
  const userDocRef = doc(firestore, 'users', userData.uid);
  console.log(`Attempting to create/update user document at path: users/${userData.uid} with data:`, JSON.stringify(userData));
  try {
    await setDoc(userDocRef, {
      uid: userData.uid,
      email: userData.email || null,
      displayName: userData.displayName || null,
      createdAt: userData.createdAt ? Timestamp.fromDate(userData.createdAt) : Timestamp.now(),
    });
    console.log(`Successfully created/updated user document for UID: ${userData.uid}`);
  } catch (error: any) {
    console.error(`CreateUserDocument Error: Failed to set document for UID ${userData.uid}. Path: users/${userData.uid}. Error:`, error.message, error.stack);
    // It's important to re-throw the error so the calling function (handleSignup) can catch it and inform the user.
    throw error;
  }
};

