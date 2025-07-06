
import type { Restaurant, Order, MenuItem, User, OrderStatus, UserRole, AgentAvailabilityStatus, VerificationStatus } from '@/types';
import { firestore, firebaseConfig, Timestamp } from '@/lib/firebase-config'; // Import firebaseConfig
import { initializeApp, deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  DocumentSnapshot,
  DocumentData,
  writeBatch,
  limit,
  runTransaction,
  increment,
} from 'firebase/firestore';

const DELIVERY_PAY_PER_ORDER = 5.00; // $5 per delivery

const transformDocument = <T extends { id: string }>(docSnap: DocumentSnapshot<DocumentData>): T | null => {
  if (!docSnap.exists()) return null;
  const data = docSnap.data();
  if (!data) return null;

  // Convert Firestore Timestamps to JS Date objects
  Object.keys(data).forEach(key => {
    if (data[key] instanceof Timestamp) {
      data[key] = (data[key] as Timestamp).toDate();
    } else if (Array.isArray(data[key])) { // Check for Timestamps in arrays (e.g., in order items if they had dates)
      data[key] = data[key].map((item: any) => {
        if (typeof item === 'object' && item !== null) {
          Object.keys(item).forEach(subKey => {
            if (item[subKey] instanceof Timestamp) {
              item[subKey] = (item[subKey] as Timestamp).toDate();
            }
          });
        }
        return item;
      });
    }
  });

  return { ...data, id: docSnap.id } as T;
};


const transformDocuments = <T extends { id: string }>(docSnaps: DocumentSnapshot<DocumentData>[]): T[] => {
  return docSnaps.map(docSnap => transformDocument<T>(docSnap)).filter(doc => doc !== null) as T[];
};

/**
 * Generates a custom human-readable ID.
 * Example: CUS-GLOBAL-20240705-12345 or ORD-NYC-20240705-67890
 * @param prefix 'CUS' for customer, 'ORD' for order.
 * @param zone A region/zone identifier.
 * @returns A formatted custom ID string.
 */
const generateCustomId = (prefix: 'CUS' | 'ORD', zone: string = 'GLOBAL'): string => {
  const date = new Date();
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const dateStr = `${year}${month}${day}`;

  // For a prototype, a random number is sufficient.
  // In production, this would be a guaranteed-unique sequential number from a counter service.
  const randomNum = Math.floor(Math.random() * 99999).toString().padStart(5, '0');
  
  return `${prefix}-${zone}-${dateStr}-${randomNum}`;
};


const sampleRestaurants: Omit<Restaurant, 'id'>[] = [
  {
    name: "Luigi's Pizzeria",
    cuisine: 'Italian',
    rating: 4.5,
    deliveryTime: '25-35 min',
    address: '123 Pizza Lane, Flavor Town',
    latitude: 40.712776, 
    longitude: -74.005974,
    contactPhone: "+1234567890",
    contactEmail: "contact@luigis.example.com",
    logoUrl: 'https://placehold.co/600x400.png',
    bannerUrl: 'https://placehold.co/1200x400.png',
    'data-ai-hint': 'italian pizza',
    ownerId: "RESTAURANT_OWNER_UID_1", // Placeholder
    openingHours: "11:00",
    closingHours: "22:00",
    verificationStatus: 'approved',
    isActive: true,
    menu: [
      { id: 'lp-margherita', name: 'Margherita Pizza', description: 'Classic delight with fresh mozzarella, tangy tomato sauce, and aromatic basil, all on a crispy, golden-brown crust.', price: 12.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'margherita pizza', category: 'Pizza', restaurantId: 'luigis-pizzeria', isVegetarian: true, rating: 4.8, portionSize: '12-inch', flavorProfile: 'Cheesy & Herbaceous' },
      { id: 'lp-pepperoni', name: 'Pepperoni Pizza', description: 'A timeless favorite featuring a generous layer of spicy pepperoni over melted mozzarella and a rich tomato base.', price: 14.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'pepperoni pizza', category: 'Pizza', restaurantId: 'luigis-pizzeria', isVegetarian: false, rating: 4.7, portionSize: '12-inch', flavorProfile: 'Spicy & Savory' },
      { id: 'lp-salad', name: 'Caesar Salad', description: 'Crisp romaine lettuce tossed with our signature Caesar dressing, crunchy croutons, and freshly grated Parmesan cheese.', price: 8.50, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'caesar salad', category: 'Salads', restaurantId: 'luigis-pizzeria', isVegetarian: true, rating: 4.4, portionSize: 'Serves 1', flavorProfile: 'Creamy & Tangy' },
    ],
  },
  {
    name: 'Bangkok Street Food',
    cuisine: 'Thai',
    rating: 4.7,
    deliveryTime: '30-40 min',
    address: '456 Spice Alley, Noodle City',
    latitude: 13.756331, 
    longitude: 100.501762,
    contactPhone: "+1234567891",
    contactEmail: "contact@bangkokstreet.example.com",
    logoUrl: 'https://placehold.co/600x400.png',
    bannerUrl: 'https://placehold.co/1200x400.png',
    'data-ai-hint': 'thai food',
    ownerId: "RESTAURANT_OWNER_UID_2", // Placeholder
    openingHours: "12:00",
    closingHours: "21:00",
    verificationStatus: 'approved',
    isActive: true,
    menu: [
      { id: 'bsf-padthai', name: 'Pad Thai', description: 'Stir-fried rice noodles with succulent shrimp, tofu, bean sprouts, and a tangy tamarind sauce, topped with crushed peanuts.', price: 13.50, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'pad thai', category: 'Noodles', restaurantId: 'bangkok-street-food', isVegetarian: false, rating: 4.9, portionSize: 'Serves 1-2', flavorProfile: 'Sweet & Sour' },
      { id: 'bsf-greencurry', name: 'Green Curry', description: 'Aromatic and spicy coconut green curry with tender chicken pieces, bamboo shoots, and fresh Thai basil.', price: 12.75, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'green curry', category: 'Curries', restaurantId: 'bangkok-street-food', isVegetarian: false, rating: 4.7, portionSize: '350g', flavorProfile: 'Spicy & Creamy' },
      { id: 'bsf-tomyum', name: 'Tom Yum Soup', description: 'A classic hot and sour soup infused with fragrant lemongrass, galangal, kaffir lime leaves, and juicy shrimp.', price: 7.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'tom yum', category: 'Soups', restaurantId: 'bangkok-street-food', isVegetarian: false, rating: 4.6, portionSize: '300ml', flavorProfile: 'Sour & Spicy' },
    ],
  },
  {
    name: "Spicy Bites",
    cuisine: 'North Indian',
    rating: 4.6,
    deliveryTime: '25-35 min',
    address: '789 Curry Lane, New Delhi',
    latitude: 28.6139,
    longitude: 77.2090,
    contactPhone: "+919876543210",
    contactEmail: "contact@spicybites.example.com",
    logoUrl: 'https://placehold.co/600x400.png',
    bannerUrl: 'https://placehold.co/1200x400.png',
    'data-ai-hint': 'indian curry',
    ownerId: "RESTAURANT_OWNER_UID_3", // Placeholder
    openingHours: "10:00",
    closingHours: "23:00",
    verificationStatus: 'approved',
    isActive: true,
    menu: [
        { id: 'sb-pbm', name: 'Paneer Butter Masala', description: 'Creamy tomato-based curry with soft paneer cubes, cooked in butter and Indian spices.', price: 11.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'butter curry', category: 'Vegetarian', restaurantId: 'spicy-bites', isVegetarian: true, rating: 4.6, portionSize: 'Serves 1–2', flavorProfile: 'Mild, Creamy, Rich' },
        { id: 'sb-ctm', name: 'Chicken Tikka Masala', description: 'Grilled marinated chicken in a spiced creamy tomato gravy.', price: 13.49, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'spicy chicken', category: 'Chicken', restaurantId: 'spicy-bites', isVegetarian: false, rating: 4.7, portionSize: 'Serves 1', flavorProfile: 'Spicy, Smoky' },
        { id: 'sb-rc', name: 'Rajma Chawal', description: 'Slow-cooked kidney beans served with steamed basmati rice.', price: 9.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'beans rice', category: 'Vegetarian', restaurantId: 'spicy-bites', isVegetarian: true, rating: 4.3, portionSize: 'Full Plate', flavorProfile: 'Earthy, Mild' },
        { id: 'sb-mrj', name: 'Mutton Rogan Josh', description: 'Kashmiri lamb curry with bold spices and slow-cooked gravy.', price: 15.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'lamb curry', category: 'Meat', restaurantId: 'spicy-bites', isVegetarian: false, rating: 4.6, portionSize: 'Serves 1', flavorProfile: 'Rich, Aromatic' },
        { id: 'sb-cb', name: 'Chole Bhature', description: 'Spiced chickpeas served with deep-fried puffed bread.', price: 8.49, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'fried bread', category: 'Vegetarian', restaurantId: 'spicy-bites', isVegetarian: true, rating: 4.5, portionSize: '2 Bhature + Chole', flavorProfile: 'Tangy, Spicy' },
        { id: 'sb-bn', name: 'Butter Naan', description: 'Tandoori-cooked naan bread brushed with melted butter.', price: 2.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'naan bread', category: 'Bread', restaurantId: 'spicy-bites', isVegetarian: true, rating: 4.8, portionSize: '1 Piece', flavorProfile: 'Buttery, Soft' },
        { id: 'sb-dm', name: 'Dal Makhani', description: 'Creamy lentils cooked overnight with butter and mild spices.', price: 10.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'lentil curry', category: 'Vegetarian', restaurantId: 'spicy-bites', isVegetarian: true, rating: 4.4, portionSize: 'Serves 2', flavorProfile: 'Creamy, Smoky' },
        { id: 'sb-ap', name: 'Aloo Paratha', description: 'Whole wheat flatbread stuffed with spiced mashed potatoes.', price: 6.49, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'stuffed flatbread', category: 'Vegetarian', restaurantId: 'spicy-bites', isVegetarian: true, rating: 4.2, portionSize: '2 Parathas', flavorProfile: 'Savory, Spiced' },
        { id: 'sb-tc', name: 'Tandoori Chicken (Half)', description: 'Chicken marinated in yogurt and spices, cooked in a tandoor.', price: 12.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'grilled chicken', category: 'Chicken', restaurantId: 'spicy-bites', isVegetarian: false, rating: 4.6, portionSize: '4 Pieces', flavorProfile: 'Smoky, Juicy' },
        { id: 'sb-gj', name: 'Gulab Jamun', description: 'Milk-based fried balls soaked in saffron sugar syrup.', price: 3.99, imageUrl: 'https://placehold.co/300x200.png', 'data-ai-hint': 'sweet syrup', category: 'Dessert', restaurantId: 'spicy-bites', isVegetarian: true, rating: 4.9, portionSize: '2 Pieces', flavorProfile: 'Sweet, Rich' },
    ],
  },
];

export const seedInitialRestaurants = async (): Promise<void> => {
  if (!firestore) {
    console.error("Firestore instance is not available for seeding.");
    return;
  }
  console.log("Attempting to seed initial restaurant data...");
  const batch = writeBatch(firestore);
  sampleRestaurants.forEach(restaurant => {
    const restaurantId = restaurant.name.toLowerCase().replace(/\s+/g, '-');
    const menuWithRestaurantId = restaurant.menu?.map(item => ({ ...item, restaurantId })) || [];
    const restaurantData = { ...restaurant, menu: menuWithRestaurantId, createdAt: Timestamp.now(), updatedAt: Timestamp.now() };
    const restaurantRef = doc(firestore, 'restaurants', restaurantId);
    batch.set(restaurantRef, restaurantData);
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

    const restaurantSnapshot = await getDocs(restaurantsCol);
    console.log(`Fetched ${restaurantSnapshot.docs.length} documents from 'restaurants' collection.`);

    if (restaurantSnapshot.docs.length === 0) {
        console.warn("The 'restaurants' collection is empty. Initial data may need to be seeded manually or via a script.");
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
  console.log(`[DB] Attempting to fetch restaurant with ID: ${id}`);
  const restaurantDocRef = doc(firestore, 'restaurants', id);
  const restaurantSnap = await getDoc(restaurantDocRef);
  if (!restaurantSnap.exists()) {
    console.warn(`[DB] No restaurant found with ID: ${id}`);
    return undefined;
  }
  const restaurant = transformDocument<Restaurant>(restaurantSnap);
  console.log(`[DB] Successfully fetched restaurant:`, restaurant);
  return restaurant || undefined;
};


export const addRestaurant = async (data: Omit<Restaurant, 'id'>): Promise<Restaurant> => {
  console.log("[DB] Attempting to add restaurant with data:", data);
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for addRestaurant.');
    throw new Error('Firestore not initialized');
  }
  try {
    const restaurantsCol = collection(firestore, 'restaurants');
    const newRestaurantData = { 
      ...data, 
      menu: [], 
      rating: data.rating || 0, 
      createdAt: Timestamp.now(), 
      updatedAt: Timestamp.now(),
      verificationStatus: data.verificationStatus || 'pending',
      isActive: data.isActive === undefined ? true : data.isActive,
    };
    const docRef = await addDoc(restaurantsCol, newRestaurantData);
    
    // After creating the restaurant, update the owner's user document with the new restaurant ID
    if (data.ownerId) {
      const userDocRef = doc(firestore, 'users', data.ownerId);
      await updateDoc(userDocRef, { restaurantId: docRef.id });
      console.log(`[DB] Updated user ${data.ownerId} with restaurantId ${docRef.id}`);
    }

    console.log("[DB] Restaurant added with ID:", docRef.id);
    const newRestaurantSnap = await getDoc(docRef);
    const createdRestaurant = transformDocument<Restaurant>(newRestaurantSnap);
    if (!createdRestaurant) {
      console.error('[DB] Failed to retrieve restaurant after adding to Firestore.');
      throw new Error('Failed to create or retrieve restaurant after adding.');
    }
    console.log("[DB] Successfully created restaurant:", createdRestaurant);
    return createdRestaurant;
  } catch (error: any) {
    console.error("[DB] Error adding restaurant:", error.message, error.stack, error);
    throw error;
  }
};

export const updateRestaurant = async (restaurantId: string, data: Partial<Omit<Restaurant, 'id'>>): Promise<void> => {
  console.log(`[DB] Attempting to update restaurant ${restaurantId} with data:`, data);
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for updateRestaurant.');
    throw new Error('Firestore not initialized');
  }
  if (!restaurantId) {
    console.error('[DB] UpdateRestaurant Error: restaurantId is missing.');
    throw new Error('Restaurant ID is required to update.');
  }
  try {
    const restaurantDocRef = doc(firestore, 'restaurants', restaurantId);
    const updateData = { ...data, updatedAt: Timestamp.now() };
    await updateDoc(restaurantDocRef, updateData);
    console.log(`[DB] Successfully updated restaurant: ${restaurantId}`);
  } catch (error: any) {
    console.error(`[DB] Error updating restaurant ${restaurantId}:`, error.message, error.stack, error);
    throw error;
  }
};

export const updateRestaurantStatus = async (restaurantId: string, status: VerificationStatus): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  if (!restaurantId) throw new Error('Restaurant ID is required.');
  const restaurantDocRef = doc(firestore, 'restaurants', restaurantId);
  await updateDoc(restaurantDocRef, {
    verificationStatus: status,
    updatedAt: Timestamp.now(),
  });
};


export const deleteRestaurant = async (restaurantId: string): Promise<void> => {
  console.log(`[DB] Attempting to delete restaurant with ID: ${restaurantId}`);
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for deleteRestaurant.');
    throw new Error('Firestore not initialized');
  }
  if (!restaurantId) {
    console.error('[DB] DeleteRestaurant Error: restaurantId is missing.');
    throw new Error('Restaurant ID is required to delete.');
  }
  try {
    const restaurantDocRef = doc(firestore, 'restaurants', restaurantId);
    await deleteDoc(restaurantDocRef);
    console.log(`[DB] Successfully deleted restaurant: ${restaurantId}`);
  } catch (error: any) {
    console.error(`[DB] Error deleting restaurant ${restaurantId}:`, error.message, error.stack, error);
    throw error;
  }
};

export const getAllOrdersForAdmin = async (): Promise<Order[]> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for getAllOrdersForAdmin.');
    return [];
  }
  console.log("[DB] Attempting to fetch all orders for admin.");
  try {
    const ordersCol = collection(firestore, 'orders');
    const qOrders = query(ordersCol, orderBy('orderDate', 'desc'));
    const orderSnapshot = await getDocs(qOrders);
    console.log(`[DB] Fetched ${orderSnapshot.docs.length} documents from 'orders' collection for admin.`);
    return transformDocuments<Order>(orderSnapshot.docs);
  } catch (error: any) {
    console.error("[DB] Error fetching all orders for admin:", error.message, error.stack, error);
    return [];
  }
};

export const updateOrderStatus = async (orderId: string, newStatus: OrderStatus): Promise<void> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for updateOrderStatus.');
    throw new Error('Firestore not initialized');
  }
  if (!orderId) {
    console.error('[DB] UpdateOrderStatus Error: orderId is missing.');
    throw new Error('Order ID is required to update status.');
  }
  console.log(`[DB] Attempting to update status of order ${orderId} to ${newStatus}`);
  try {
    const orderDocRef = doc(firestore, 'orders', orderId);
    await updateDoc(orderDocRef, {
      status: newStatus,
      updatedAt: Timestamp.now(),
    });
    console.log(`[DB] Successfully updated status of order ${orderId} to ${newStatus}`);
  } catch (error: any) {
    console.error(`[DB] Error updating status for order ${orderId}:`, error.message, error.stack, error);
    throw error;
  }
};

export const assignAgentToOrder = async (orderId: string, agentId: string, agentName: string): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  if (!orderId || !agentId || !agentName) throw new Error('Order ID, Agent ID, and Agent Name are required.');
  console.log(`[DB] Assigning agent ${agentName} (ID: ${agentId}) to order ${orderId}`);
  try {
    const orderDocRef = doc(firestore, 'orders', orderId);
    await updateDoc(orderDocRef, {
      agentId: agentId,
      agentName: agentName,
      status: 'pending_agent_acceptance',
      updatedAt: Timestamp.now(),
    });
    console.log(`[DB] Successfully assigned agent to order ${orderId}`);
  } catch (error: any) {
    console.error(`[DB] Error assigning agent to order ${orderId}:`, error);
    throw error;
  }
};

export const agentAcceptOrder = async (orderId: string, agentId: string): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  console.log(`[DB] Agent ${agentId} accepting order ${orderId}`);
  try {
    const batch = writeBatch(firestore);

    const orderDocRef = doc(firestore, 'orders', orderId);
    batch.update(orderDocRef, { status: 'out_for_delivery', updatedAt: Timestamp.now() });

    const agentDocRef = doc(firestore, 'users', agentId);
    batch.update(agentDocRef, { availabilityStatus: 'on_delivery' });

    await batch.commit();
    console.log(`[DB] Agent ${agentId} successfully accepted order ${orderId}`);
  } catch (error: any) {
    console.error(`[DB] Error accepting order ${orderId} by agent ${agentId}:`, error);
    throw error;
  }
};

export const agentRejectOrder = async (orderId: string, agentId: string): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  console.log(`[DB] Agent ${agentId} rejecting order ${orderId}`);
  try {
    const orderDocRef = doc(firestore, 'orders', orderId);
    await updateDoc(orderDocRef, {
      status: 'pending',
      agentId: null,
      agentName: null,
      updatedAt: Timestamp.now(),
    });
    console.log(`[DB] Agent ${agentId} successfully rejected order ${orderId}`);
  } catch (error: any) {
    console.error(`[DB] Error rejecting order ${orderId} by agent ${agentId}:`, error);
    throw error;
  }
};

export const agentUpdateOrderStatus = async (orderId: string, agentId: string, newStatus: OrderStatus): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  console.log(`[DB] Agent ${agentId} updating order ${orderId} to status ${newStatus}`);

  try {
    await runTransaction(firestore, async (transaction) => {
      const orderDocRef = doc(firestore, 'orders', orderId);
      const agentDocRef = doc(firestore, 'users', agentId);

      const orderSnap = await transaction.get(orderDocRef);
      if (!orderSnap.exists() || orderSnap.data().agentId !== agentId) {
        throw new Error("Order not found or you are not assigned to this order.");
      }
      
      const orderData = orderSnap.data();

      // Update order status
      transaction.update(orderDocRef, { status: newStatus, updatedAt: Timestamp.now() });

      // If the order is delivered, the agent becomes available again and we calculate earnings
      if (newStatus === 'delivered' && !orderData.earningsCalculated) {
        transaction.update(agentDocRef, { 
          availabilityStatus: 'available',
          deliveriesCompleted: increment(1),
          totalEarnings: increment(DELIVERY_PAY_PER_ORDER),
          pendingPayout: increment(DELIVERY_PAY_PER_ORDER)
        });
        // Mark order as calculated
        transaction.update(orderDocRef, { 
          earningsCalculated: true,
          deliveryFeeForAgent: DELIVERY_PAY_PER_ORDER
        });
      }
    });

    console.log(`[DB] Agent ${agentId} successfully updated order ${orderId} and processed earnings.`);
  } catch (error: any) {
    console.error(`[DB] Error in transaction for order ${orderId} by agent ${agentId}:`, error);
    throw error;
  }
};

export const getOrdersByUserId = async (userId: string): Promise<Order[]> => {
  if (!userId) return [];
  const ordersCol = collection(firestore, 'orders');
  const qOrders = query(ordersCol, where('userId', '==', userId));
  const orderSnapshot = await getDocs(qOrders);
  
  const userOrders = transformDocuments<Order>(orderSnapshot.docs);

  return userOrders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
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

export const createOrder = async (orderData: Omit<Order, 'id' | 'orderDate' | 'status' | 'updatedAt' | 'ownerId'>): Promise<Order> => {
  const now = Timestamp.fromDate(new Date());

  // Generate the new custom ID for the order
  const newOrderId = generateCustomId('ORD', 'NYC'); // Using 'NYC' as a placeholder zone

  const restaurant = await getRestaurantById(orderData.restaurantId);
  if (!restaurant) {
    throw new Error(`Restaurant with ID ${orderData.restaurantId} not found.`);
  }

  const newOrderData = {
    ...orderData,
    id: newOrderId, // Also store it inside the document for convenience
    ownerId: restaurant.ownerId, // Add the owner's UID to the order
    orderDate: now,
    updatedAt: now,
    status: 'pending' as const,
    agentId: null,
    agentName: null,
    earningsCalculated: false,
    deliveryFeeForAgent: 0,
  };
  
  // Use setDoc with the custom ID
  const docRef = doc(firestore, 'orders', newOrderId);
  await setDoc(docRef, newOrderData);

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
  
  // Generate a custom ID if one isn't provided (for new users)
  const customId = userData.customId || generateCustomId('CUS', 'GLOBAL');

  const dataToSave: Partial<User> & { uid: string; email: string | null; createdAt: Timestamp; role: UserRole; customId: string; } = {
    uid: userData.uid,
    customId: customId, // Add custom ID
    email: userData.email || null,
    displayName: userData.displayName || userData.fullName || "",
    fullName: userData.fullName || "",
    phone: userData.phone || "",
    createdAt: userData.createdAt instanceof Date ? Timestamp.fromDate(userData.createdAt) : Timestamp.now(),
    role: userData.role || 'customer',
    restaurantId: userData.restaurantId || null, // Include restaurantId
    deliveriesCompleted: userData.deliveriesCompleted || 0,
    totalEarnings: userData.totalEarnings || 0,
    pendingPayout: userData.pendingPayout || 0,
    lastPayoutDate: userData.lastPayoutDate || null,
  };

  if (userData.role === 'agent') {
    dataToSave.availabilityStatus = userData.availabilityStatus || 'available';
  }

  console.log(`[DB] Attempting to create/update user document at path: users/${userData.uid} with data:`, JSON.stringify(dataToSave));
  try {
    await setDoc(userDocRef, dataToSave, { merge: true });
    console.log(`[DB] Successfully created/updated user document for UID: ${userData.uid}`);
  } catch (error: any) {
    console.error(`[DB] CreateUserDocument Error: Failed to set document for UID ${userData.uid}. Path: users/${userData.uid}. Error:`, error.message, error.stack, error);
    throw error;
  }
};


export const getUserDocument = async (uid: string): Promise<User | null> => {
  if (!uid) {
    console.error("[DB] getUserDocument: UID is missing.");
    return null;
  }
  console.log(`[DB] Attempting to fetch user document for UID: ${uid}`);
  try {
    const userDocRef = doc(firestore, 'users', uid);
    const userSnap = await getDoc(userDocRef);
    if (!userSnap.exists()) {
      console.warn(`[DB] No user document found for UID: ${uid}`);
      return null;
    }
    const user = transformDocument<User>(userSnap);
    console.log(`[DB] Successfully fetched user document for UID ${uid}:`, user);
    return user;
  } catch (error) {
    console.error(`[DB] Error fetching user document for UID ${uid}:`, error);
    return null;
  }
};

export const getAllUsers = async (): Promise<User[]> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for getAllUsers.');
    return [];
  }
  console.log("[DB] Attempting to fetch all users.");
  try {
    const usersCol = collection(firestore, 'users');
    const usersSnapshot = await getDocs(usersCol);
    console.log(`[DB] Fetched ${usersSnapshot.docs.length} documents from 'users' collection.`);
    return transformDocuments<User>(usersSnapshot.docs);
  } catch (error) {
    console.error("[DB] Error fetching all users:", error);
    return [];
  }
};

export const getUsersByRole = async (role: UserRole): Promise<User[]> => {
  if (!firestore) return [];
  console.log(`[DB] Fetching users with role: ${role}`);
  const usersCol = collection(firestore, 'users');
  const q = query(usersCol, where('role', '==', role));
  const snapshot = await getDocs(q);
  console.log(`[DB] Found ${snapshot.docs.length} users with role ${role}.`);
  return transformDocuments<User>(snapshot.docs);
};


export const getAvailableAgents = async (): Promise<User[]> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for getAvailableAgents.');
    return [];
  }
  console.log("[DB] Attempting to fetch available agents.");
  try {
    const usersCol = collection(firestore, 'users');
    // For now, just fetching all agents. Ideally, filter by availabilityStatus === 'available'
    const qAgents = query(usersCol, where('role', '==', 'agent'));
    const agentSnapshot = await getDocs(qAgents);
    console.log(`[DB] Fetched ${agentSnapshot.docs.length} agent documents.`);
    return transformDocuments<User>(agentSnapshot.docs);
  } catch (error: any) {
    console.error("[DB] Error fetching available agents:", error);
    return [];
  }
};

export const updateUser = async (userId: string, data: Partial<User>): Promise<void> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for updateUser.');
    throw new Error('Firestore not initialized');
  }
  if (!userId) {
    console.error('[DB] UpdateUser Error: userId is missing.');
    throw new Error('User ID is required to update user document.');
  }
  const userDocRef = doc(firestore, 'users', userId);
  console.log(`[DB] Attempting to update user document at path: users/${userId} with data:`, JSON.stringify(data));
  try {
    const updateData: { [key: string]: any } = { ...data };
    // Firestore doesn't allow 'undefined' values, so remove them
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });
     if (updateData.createdAt && updateData.createdAt instanceof Date) {
        updateData.createdAt = Timestamp.fromDate(updateData.createdAt);
     } else if (updateData.createdAt === undefined || updateData.createdAt === null) {
        delete updateData.createdAt; // Don't try to write undefined
     }
    await updateDoc(userDocRef, updateData);
    console.log(`[DB] Successfully updated user document for UID: ${userId}`);
  } catch (error: any) {
    console.error(`[DB] UpdateUser Error: Failed to update document for UID ${userId}. Error:`, error.message, error.stack, error);
    throw error;
  }
};

export const createNewAuthUserAndFirestoreDoc = async (userData: any): Promise<void> => {
  // Use a unique name for the temporary app to avoid conflicts
  const tempAppName = `new-user-app-${Date.now()}`;
  const tempApp = initializeApp(firebaseConfig, tempAppName);
  const tempAuth = getAuth(tempApp);

  try {
    // 1. Create the user in Firebase Authentication
    const userCredential = await createUserWithEmailAndPassword(
      tempAuth,
      userData.email,
      userData.password
    );
    const firebaseUser = userCredential.user;

    // 2. Create the user document in Firestore with the new UID and specified role
    const newUserForDb: User = {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      fullName: userData.fullName || '',
      phone: userData.phone || '',
      createdAt: new Date(),
      role: userData.role, // Role comes from the admin form
      // Set default availability status if the new user is an agent
      ...(userData.role === 'agent' && { 
        availabilityStatus: 'available',
        deliveriesCompleted: 0,
        totalEarnings: 0,
        pendingPayout: 0,
        lastPayoutDate: null,
      }),
    };

    // This existing function will handle writing to Firestore
    await createUserDocument(newUserForDb);

  } catch (error) {
    // Re-throw the error so the UI can catch it and display a message
    console.error("Error in createNewAuthUserAndFirestoreDoc:", error);
    throw error;
  } finally {
    // 3. Clean up the temporary app instance
    await deleteApp(tempApp);
  }
};

export const processAgentPayout = async (agentId: string): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  if (!agentId) throw new Error('Agent ID is required to process a payout.');
  console.log(`[DB] Processing payout for agent ${agentId}`);
  
  const agentDocRef = doc(firestore, 'users', agentId);
  
  try {
    await updateDoc(agentDocRef, {
      pendingPayout: 0,
      lastPayoutDate: Timestamp.now(),
    });
    console.log(`[DB] Successfully processed payout for agent ${agentId}`);
  } catch (error: any) {
    console.error(`[DB] Error processing payout for agent ${agentId}:`, error);
    throw error;
  }
};


// === NEW RESTAURANT-FOCUSED FUNCTIONS ===

export const getRestaurantByOwnerId = async (ownerId: string): Promise<Restaurant | null> => {
  if (!firestore || !ownerId) return null;
  const restaurantsCol = collection(firestore, 'restaurants');
  const q = query(restaurantsCol, where('ownerId', '==', ownerId), limit(1));
  const snapshot = await getDocs(q);
  if (snapshot.empty) {
    return null;
  }
  return transformDocument<Restaurant>(snapshot.docs[0]);
};

export const restaurantUpdateOrderStatus = async (orderId: string, restaurantId: string, newStatus: OrderStatus): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  
  const orderDocRef = doc(firestore, 'orders', orderId);
  
  // Optional: Verify the restaurant has authority over this order before updating
  // This is good practice and can be done here or more securely in Firestore Rules
  const orderSnap = await getDoc(orderDocRef);
  if (!orderSnap.exists() || orderSnap.data().restaurantId !== restaurantId) {
    throw new Error("Order not found or you do not have permission to modify it.");
  }
  
  await updateDoc(orderDocRef, {
    status: newStatus,
    updatedAt: Timestamp.now(),
  });
};
