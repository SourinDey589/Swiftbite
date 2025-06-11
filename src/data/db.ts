
import type { Restaurant, Order, MenuItem, User } from '@/types';
import { firestore, Timestamp } from '@/lib/firebase-config';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc, // Added updateDoc
  query,
  where,
  orderBy,
  DocumentSnapshot,
  DocumentData,
  writeBatch,
  limit,
} from 'firebase/firestore';

const transformDocument = <T extends { id: string }>(docSnap: DocumentSnapshot<DocumentData>): T | null => {
  if (!docSnap.exists()) return null;
  const data = docSnap.data();
  if (!data) return null;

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

const sampleRestaurants: Restaurant[] = [
  {
    id: 'luigis-pizzeria',
    name: "Luigi's Pizzeria",
    cuisine: 'Italian',
    rating: 4.5,
    deliveryTime: '25-35 min',
    imageUrl: 'https://placehold.co/600x400.png',
    'data-ai-hint': 'italian pizza',
    address: '123 Pizza Lane, Flavor Town',
    menu: [
      { id: 'lp-margherita', name: 'Margherita Pizza', description: 'Classic delight with fresh mozzarella and basil.', price: 12.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'margherita pizza', category: 'Pizza', restaurantId: 'luigis-pizzeria' },
      { id: 'lp-pepperoni', name: 'Pepperoni Pizza', description: 'Generously topped with spicy pepperoni.', price: 14.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'pepperoni pizza', category: 'Pizza', restaurantId: 'luigis-pizzeria' },
      { id: 'lp-salad', name: 'Caesar Salad', description: 'Crisp romaine, parmesan, and croutons.', price: 8.50, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'caesar salad', category: 'Salads', restaurantId: 'luigis-pizzeria' },
    ],
  },
  {
    id: 'bangkok-street-food',
    name: 'Bangkok Street Food',
    cuisine: 'Thai',
    rating: 4.7,
    deliveryTime: '30-40 min',
    imageUrl: 'https://placehold.co/600x400.png',
    'data-ai-hint': 'thai food',
    address: '456 Spice Alley, Noodle City',
    menu: [
      { id: 'bsf-padthai', name: 'Pad Thai', description: 'Stir-fried rice noodles with shrimp, tofu, and peanuts.', price: 13.50, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'pad thai', category: 'Noodles', restaurantId: 'bangkok-street-food' },
      { id: 'bsf-greencurry', name: 'Green Curry', description: 'Spicy coconut green curry with chicken or tofu.', price: 12.75, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'green curry', category: 'Curries', restaurantId: 'bangkok-street-food' },
      { id: 'bsf-tomyum', name: 'Tom Yum Soup', description: 'Hot and sour soup with lemongrass and shrimp.', price: 7.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'tom yum', category: 'Soups', restaurantId: 'bangkok-street-food' },
    ],
  },
  {
    id: 'the-burger-joint',
    name: 'The Burger Joint',
    cuisine: 'American',
    rating: 4.3,
    deliveryTime: '20-30 min',
    imageUrl: 'https://placehold.co/600x400.png',
    'data-ai-hint': 'burger fries',
    address: '789 Grill Road, Pattyville',
    menu: [
      { id: 'tbj-classic', name: 'Classic Burger', description: 'Juicy beef patty with all the fixings.', price: 10.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'classic burger', category: 'Burgers', restaurantId: 'the-burger-joint' },
      { id: 'tbj-fries', name: 'Crispy Fries', description: 'Golden and crispy shoestring fries.', price: 4.50, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'french fries', category: 'Sides', restaurantId: 'the-burger-joint' },
      { id: 'tbj-milkshake', name: 'Vanilla Milkshake', description: 'Thick and creamy vanilla milkshake.', price: 6.00, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'vanilla milkshake', category: 'Drinks', restaurantId: 'the-burger-joint' },
    ],
  },
];

export const seedInitialRestaurants = async (): Promise<void> => {
  if (!firestore) {
    console.error("Firestore instance is not available for seeding.");
    return;
  }
  const batch = writeBatch(firestore);
  sampleRestaurants.forEach(restaurant => {
    const restaurantRef = doc(firestore, 'restaurants', restaurant.id);
    batch.set(restaurantRef, restaurant);
  });
  try {
    await batch.commit();
    console.log("Successfully seeded initial restaurant data.");
  } catch (error) {
    console.error("Error seeding initial restaurant data:", error);
  }
};


export const getRestaurants = async (): Promise<Restaurant[]> => {
  if (firestore && firestore.app && firestore.app.options && firestore.app.options.projectId) {
    // console.log('Firestore initialized with projectId:', firestore.app.options.projectId);
  } else {
    console.error('Firestore instance or its options are not available. Check Firebase initialization in src/lib/firebase-config.ts.');
    return [];
  }
  try {
    const restaurantsCol = collection(firestore, 'restaurants');
    console.log(`Fetching documents from 'restaurants' collection in project ${firestore.app.options.projectId}...`);
    
    const q = query(restaurantsCol, limit(1));
    const snapshotForSeedingCheck = await getDocs(q);
    if (snapshotForSeedingCheck.empty) {
      console.log("Restaurants collection is empty. Attempting to seed initial data...");
      await seedInitialRestaurants();
    }
    
    const restaurantSnapshot = await getDocs(restaurantsCol);
    console.log(`Fetched ${restaurantSnapshot.docs.length} documents from 'restaurants' collection.`);
    
    if (restaurantSnapshot.docs.length === 0) {
        console.log("The 'restaurants' collection is still empty after attempting to seed or was not empty initially but query returned no documents. Please check your Firestore data and security rules.");
    }

    return transformDocuments<Restaurant>(restaurantSnapshot.docs);
  } catch (error) {
    console.error("Error fetching restaurants:", error);
    throw error; 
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
  const qOrders = query(ordersCol, where('userId', '==', userId), orderBy('orderDate', 'desc'));
  const orderSnapshot = await getDocs(qOrders);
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

export const createUserDocument = async (userData: User): Promise<void> => {
  if (!userData.uid) {
    console.error("CreateUserDocument Error: User UID is missing in userData.");
    throw new Error("User UID is required to create user document.");
  }
  const userDocRef = doc(firestore, 'users', userData.uid);
  // Ensure all fields are present, even if empty or default, to maintain consistent document structure.
  const dataToSave = {
    uid: userData.uid,
    email: userData.email || null,
    displayName: userData.displayName || userData.fullName || "", // Fallback displayName to fullName
    fullName: userData.fullName || "", 
    phone: userData.phone || "",     
    createdAt: userData.createdAt ? Timestamp.fromDate(userData.createdAt) : Timestamp.now(),
    isAdmin: userData.isAdmin || false, 
  };
  console.log(`Attempting to create/update user document at path: users/${userData.uid} with data:`, JSON.stringify(dataToSave));
  try {
    await setDoc(userDocRef, dataToSave, { merge: true }); // Use merge:true to be safe if creating or updating
    console.log(`Successfully created/updated user document for UID: ${userData.uid}`);
  } catch (error: any) {
    console.error(`CreateUserDocument Error: Failed to set document for UID ${userData.uid}. Path: users/${userData.uid}. Error:`, error.message, error.stack, error);
    throw error;
  }
};


export const getUserDocument = async (uid: string): Promise<User | null> => {
  if (!uid) {
    console.error("getUserDocument: UID is missing.");
    return null;
  }
  try {
    const userDocRef = doc(firestore, 'users', uid);
    const userSnap = await getDoc(userDocRef);
    return transformDocument<User>(userSnap);
  } catch (error) {
    console.error(`Error fetching user document for UID ${uid}:`, error);
    return null;
  }
};

export const getAllUsers = async (): Promise<User[]> => {
  if (!firestore) {
    console.error('Firestore instance is not available for getAllUsers.');
    return [];
  }
  try {
    const usersCol = collection(firestore, 'users');
    const usersSnapshot = await getDocs(usersCol);
    console.log(`Fetched ${usersSnapshot.docs.length} documents from 'users' collection.`);
    return transformDocuments<User>(usersSnapshot.docs);
  } catch (error) {
    console.error("Error fetching all users:", error);
    return []; 
  }
};

export const updateUser = async (userId: string, data: Partial<User>): Promise<void> => {
  if (!firestore) {
    console.error('Firestore instance is not available for updateUser.');
    throw new Error('Firestore not initialized');
  }
  if (!userId) {
    console.error('UpdateUser Error: userId is missing.');
    throw new Error('User ID is required to update user document.');
  }
  const userDocRef = doc(firestore, 'users', userId);
  console.log(`Attempting to update user document at path: users/${userId} with data:`, JSON.stringify(data));
  try {
    // Ensure createdAt is not accidentally overwritten with a client-side undefined or null
    const updateData = { ...data };
    if (updateData.createdAt === undefined || updateData.createdAt === null) {
        delete updateData.createdAt;
    } else if (updateData.createdAt instanceof Date) {
        // Convert Date to Timestamp if it's being updated
        updateData.createdAt = Timestamp.fromDate(updateData.createdAt);
    }

    await updateDoc(userDocRef, updateData);
    console.log(`Successfully updated user document for UID: ${userId}`);
  } catch (error: any) {
    console.error(`UpdateUser Error: Failed to update document for UID ${userId}. Error:`, error.message, error.stack, error);
    throw error;
  }
};
