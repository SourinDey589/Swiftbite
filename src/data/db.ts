

import type { Firestore } from 'firebase/firestore';
import type { Restaurant, Order, MenuItem, User, OrderStatus, UserRole, AgentAvailabilityStatus, VerificationStatus, RestaurantApplication, Review, ItemReview, AgentApplication, Address, PaymentMethod } from '@/types';
import { Timestamp } from 'firebase/firestore'; 
import { initializeApp, deleteApp, type User as FirebaseUser } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, onAuthStateChanged } from 'firebase/auth';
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
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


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
const generateCustomId = (prefix: 'CUS' | 'ORD' | 'USR', zone: string = 'GLOBAL'): string => {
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


export const getRestaurants = async (firestore: Firestore): Promise<Restaurant[]> => {
  if (firestore && firestore.app && firestore.app.options && firestore.app.options.projectId) {
    // console.log('Firestore initialized with projectId:', firestore.app.options.projectId);
  } else {
    console.error('Firestore instance or its options are not available. Check Firebase initialization in src/lib/firebase-config.ts.');
    return [];
  }
  try {
    const restaurantsCol = collection(firestore, 'restaurants');
    const restaurantSnapshot = await getDocs(restaurantsCol);
    return transformDocuments<Restaurant>(restaurantSnapshot.docs);
  } catch (error) {
    console.error("Error fetching restaurants:", error);
    throw error;
  }
};

export const getRestaurantById = async (firestore: Firestore, id: string): Promise<Restaurant | undefined> => {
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


export const addRestaurant = async (firestore: Firestore, data: Omit<Restaurant, 'id'>): Promise<Restaurant> => {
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
      reviewCount: 0,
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

export const updateRestaurant = async (firestore: Firestore, restaurantId: string, data: Partial<Omit<Restaurant, 'id'>>): Promise<void> => {
  console.log(`[DB] Attempting to update restaurant ${restaurantId} with data:`, data);
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for updateRestaurant.');
    throw new Error('Firestore not initialized');
  }
  if (!restaurantId) {
    console.error('[DB] UpdateRestaurant Error: restaurantId is missing.');
    throw new Error('Restaurant ID is required to update.');
  }

  const restaurantDocRef = doc(firestore, 'restaurants', restaurantId);
  const updateData = { ...data, updatedAt: Timestamp.now() };

  await updateDoc(restaurantDocRef, updateData)
    .then(() => {
        console.log(`[DB] Successfully updated restaurant: ${restaurantId}`);
    })
    .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: restaurantDocRef.path,
            operation: 'update',
            requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
        console.error(`[DB] Error updating restaurant ${restaurantId}:`, serverError.message, serverError.stack, serverError);
        throw serverError;
    });
};

export const updateRestaurantStatus = async (firestore: Firestore, restaurantId: string, status: VerificationStatus): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  if (!restaurantId) throw new Error('Restaurant ID is required.');
  const restaurantDocRef = doc(firestore, 'restaurants', restaurantId);
  await updateDoc(restaurantDocRef, {
    verificationStatus: status,
    updatedAt: Timestamp.now(),
  });
};


export const deleteRestaurant = async (firestore: Firestore, restaurantId: string): Promise<void> => {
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

export const getAllOrdersForAdmin = async (firestore: Firestore): Promise<Order[]> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for getAllOrdersForAdmin.');
    return [];
  }
  console.log("[DB] Attempting to fetch all orders for admin.");
  const ordersCol = collection(firestore, 'orders');
  try {
    const qOrders = query(ordersCol, orderBy('orderDate', 'desc'));
    const orderSnapshot = await getDocs(qOrders)
      .catch(async (serverError) => {
          const permissionError = new FirestorePermissionError({
              path: ordersCol.path,
              operation: 'list',
          });
          errorEmitter.emit('permission-error', permissionError);
          // Re-throw the original error to be caught by the outer try-catch
          throw serverError;
      });
    console.log(`[DB] Fetched ${orderSnapshot.docs.length} documents from 'orders' collection for admin.`);
    return transformDocuments<Order>(orderSnapshot.docs);
  } catch (error: any) {
    // This will catch the re-thrown error from the catch block above
    console.error("[DB] Error fetching all orders for admin:", error);
    // Return empty array to prevent dashboard crash
    return [];
  }
};


export const updateOrderStatus = async (firestore: Firestore, orderId: string, newStatus: OrderStatus): Promise<void> => {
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

// This function provides a secure way for a restaurant owner to update an order's status.
// The security is handled entirely by Firestore rules, not by this function.
export const restaurantUpdateOrderStatus = async (
  firestore: Firestore,
  orderId: string,
  newStatus: OrderStatus,
  ownerId: string
): Promise<void> => {
  if (!firestore) throw new Error("Firestore not initialized");
  if (!orderId) throw new Error("Order ID is required.");
  
  const orderDocRef = doc(firestore, 'orders', orderId);
  const updateData = {
    status: newStatus,
    updatedAt: Timestamp.now(),
  };

  await updateDoc(orderDocRef, updateData)
    .then(() => {
        console.log(`[DB] Successfully updated order ${orderId} to status ${newStatus}.`);
    })
    .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: orderDocRef.path,
            operation: 'update',
            requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
        // We throw the error so the UI can catch it and show a toast.
        throw serverError;
    });
};


export const assignAgentToOrder = async (firestore: Firestore, orderId: string, agentId: string, agentName: string): Promise<void> => {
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

export const agentAcceptOrder = async (firestore: Firestore, orderId: string, agentId: string): Promise<void> => {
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

export const agentRejectOrder = async (firestore: Firestore, orderId: string, agentId: string): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  console.log(`[DB] Agent ${agentId} rejecting order ${orderId}`);
  try {
    const orderDocRef = doc(firestore, 'orders', orderId);
    await updateDoc(orderDocRef, {
      status: 'ready_for_pickup', // Return to the available pool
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

// New function for agents to claim an unassigned order
export const agentClaimOrder = async (firestore: Firestore, orderId: string, agent: User): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  if (!agent.uid || !agent.fullName) throw new Error('Agent details are incomplete.');

  try {
    await runTransaction(firestore, async (transaction) => {
      const orderDocRef = doc(firestore, 'orders', orderId);
      const agentDocRef = doc(firestore, 'users', agent.uid);

      const orderSnap = await transaction.get(orderDocRef);
      if (!orderSnap.exists()) {
        throw new Error("Order not found.");
      }

      const orderData = orderSnap.data();
      if (orderData.status !== 'ready_for_pickup' || orderData.agentId) {
        throw new Error("This order is no longer available to be claimed.");
      }

      // All good, claim the order and set it to out for delivery
      transaction.update(orderDocRef, {
        agentId: agent.uid,
        agentName: agent.fullName,
        status: 'out_for_delivery', 
        updatedAt: Timestamp.now(),
      });

      // Set agent to be on delivery
      transaction.update(agentDocRef, {
        availabilityStatus: 'on_delivery',
      });
    });
    console.log(`[DB] Agent ${agent.uid} successfully claimed order ${orderId}`);
  } catch (error: any) {
    console.error(`[DB] Transaction failed for agent ${agent.uid} claiming order ${orderId}:`, error);
    // Re-throw the specific error message to be displayed in the UI
    throw new Error(error.message || "Failed to claim order due to a conflict or server error.");
  }
};


export const agentUpdateOrderStatus = async (firestore: Firestore, orderId: string, agentId: string, newStatus: OrderStatus): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  console.log(`[DB] Agent ${agentId} updating order ${orderId} to status ${newStatus}`);

  const orderDocRef = doc(firestore, 'orders', orderId);
  const agentDocRef = doc(firestore, 'users', agentId);
  const updateData = { status: newStatus, updatedAt: Timestamp.now() };

  try {
    await runTransaction(firestore, async (transaction) => {
      const orderSnap = await transaction.get(orderDocRef);
      if (!orderSnap.exists() || orderSnap.data().agentId !== agentId) {
        throw new Error("Order not found or you are not assigned to this order.");
      }
      
      const orderData = orderSnap.data();

      // Update order status
      transaction.update(orderDocRef, updateData);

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
     const permissionError = new FirestorePermissionError({
        path: orderDocRef.path,
        operation: 'update',
        requestResourceData: updateData,
    });
    errorEmitter.emit('permission-error', permissionError);
    throw error;
  }
};

export const getOrdersByUserId = async (firestore: Firestore, userId: string): Promise<Order[]> => {
  if (!userId) return [];
  const ordersCol = collection(firestore, 'orders');
  const qOrders = query(ordersCol, where('userId', '==', userId));
  const orderSnapshot = await getDocs(qOrders);
  
  const userOrders = transformDocuments<Order>(orderSnapshot.docs);

  return userOrders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
};


export const getOrderById = async (firestore: Firestore, orderId: string, viewerId?: string, isAdmin: boolean = false): Promise<Order | undefined> => {
  if (!orderId) {
    console.error("getOrderById: orderId is undefined or empty");
    return undefined;
  }
  const orderDocRef = doc(firestore, 'orders', orderId);
  const orderSnap = await getDoc(orderDocRef);
  const order = transformDocument<Order>(orderSnap);

  if (!order) {
    return undefined;
  }

  // Security Check: Fetch customer details if the viewer is an admin OR if the viewer is the customer themselves.
  // This prevents other roles (like restaurant owners or agents) from accessing sensitive user data.
  const isViewerTheCustomer = viewerId === order.userId;

  if (isAdmin || isViewerTheCustomer) {
    try {
      const customer = await getUserDocument(firestore, order.userId);
      if (customer) {
        order.customer = customer;
      }
    } catch (e) {
      console.warn(`[DB] Authorized user viewing order ${orderId}, but failed to fetch customer ${order.userId}.`, e);
    }
  }

  return order;
};



export const createOrder = async (firestore: Firestore, orderData: Omit<Order, 'id' | 'orderDate' | 'status' | 'updatedAt' | 'ownerId'>): Promise<Order> => {
    if (!firestore) throw new Error("Firestore not initialized");

    const newOrderId = generateCustomId('ORD', 'NYC');
    const restaurant = await getRestaurantById(firestore, orderData.restaurantId);
    if (!restaurant) {
        // Since we are creating orders for each sub-cart, it's better to just throw.
        throw new Error(`Restaurant with ID ${orderData.restaurantId} not found.`);
    }

    const orderDocRef = doc(collection(firestore, 'orders'));
    const userDocRef = doc(firestore, 'users', orderData.userId);

    const now = Timestamp.fromDate(new Date());

    const newOrderData: Omit<Order, 'id'> = {
        ...orderData,
        ownerId: restaurant.ownerId,
        restaurantAddress: restaurant.address,
        orderDate: now,
        updatedAt: now,
        status: 'pending' as const,
        agentId: null,
        agentName: null,
        earningsCalculated: false,
        deliveryFeeForAgent: 0,
        hasBeenReviewed: false,
    };

    try {
        const finalOrder = await runTransaction(firestore, async (transaction) => {
            if (orderData.paymentMethod === 'wallet') {
                const userSnap = await transaction.get(userDocRef);
                if (!userSnap.exists()) {
                    throw new Error("User not found.");
                }
                const userData = userSnap.data() as User;
                if ((userData.walletBalance || 0) < orderData.totalAmount) {
                    throw new Error("Insufficient wallet balance.");
                }
                transaction.update(userDocRef, {
                    walletBalance: increment(-orderData.totalAmount)
                });
            }
            
            transaction.set(orderDocRef, newOrderData);
            
            return { id: orderDocRef.id, ...newOrderData };
        });

        console.log(`[DB] Successfully created order ${orderDocRef.id} via transaction.`);
        return finalOrder as Order;
    } catch (error: any) {
        console.error("Error in createOrder transaction: ", error);
        const permissionError = new FirestorePermissionError({
            path: `Transaction failed. Potential issue with 'orders' create or 'users' update.`,
            operation: 'create',
            requestResourceData: newOrderData,
        });
        errorEmitter.emit('permission-error', permissionError);
        throw error;
    }
};

export const createUserDocument = async (firestore: Firestore, userData: User): Promise<void> => {
  if (!userData.uid) {
    console.error("CreateUserDocument Error: User UID is missing in userData.");
    throw new Error("User UID is required to create user document.");
  }
  const userDocRef = doc(firestore, 'users', userData.uid);
  
  // Generate a custom ID if one isn't provided (for new users)
  const customId = userData.customId || generateCustomId('USR', 'GLOBAL');

  const dataToSave: Partial<User> & { uid: string; email: string | null; createdAt: Timestamp; role: UserRole; customId: string; } = {
    uid: userData.uid,
    customId: customId, // Add custom ID
    email: userData.email || null,
    photoURL: userData.photoURL || "",
    displayName: userData.displayName || userData.fullName || "",
    fullName: userData.fullName || "",
    phone: userData.phone || "",
    createdAt: userData.createdAt instanceof Date ? Timestamp.fromDate(userData.createdAt) : Timestamp.now(),
    role: userData.role || 'customer',
    restaurantId: userData.restaurantId || null, // Include restaurantId
    walletBalance: userData.walletBalance || 0, // Initialize wallet balance
  };

  if (userData.role === 'agent') {
    dataToSave.availabilityStatus = userData.availabilityStatus || 'available';
    dataToSave.deliveriesCompleted = userData.deliveriesCompleted || 0;
    dataToSave.totalEarnings = userData.totalEarnings || 0;
    dataToSave.pendingPayout = userData.pendingPayout || 0;
    dataToSave.lastPayoutDate = userData.lastPayoutDate || null;
    dataToSave.rating = userData.rating || 0;
    dataToSave.reviewCount = userData.reviewCount || 0;
  }

  console.log(`[DB] Attempting to create/update user document at path: users/${userData.uid} with data:`, JSON.stringify(dataToSave));
  try {
    await setDoc(userDocRef, dataToSave, { merge: true });
    console.log(`[DB] Successfully created/updated user document for UID: ${userData.uid}`);
  } catch (error: any) {
    console.error(`[DB] CreateUserDocument Error: Failed to set document for UID ${userData.uid}. Error:`, error.message, error.stack, error);
    throw error;
  }
};


export const getUserDocument = async (firestore: Firestore, uid: string): Promise<User | null> => {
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

export const getAllUsers = async (firestore: Firestore): Promise<User[]> => {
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
    throw new Error(`Failed to fetch users: ${error}`);
  }
};

export const getUsersByRole = async (firestore: Firestore, role: UserRole): Promise<User[]> => {
  if (!firestore) return [];
  console.log(`[DB] Fetching users with role: ${role}`);
  const usersCol = collection(firestore, 'users');
  const q = query(usersCol, where('role', '==', role));
  const snapshot = await getDocs(q);
  console.log(`[DB] Found ${snapshot.docs.length} users with role ${role}.`);
  return transformDocuments<User>(snapshot.docs);
};


export const getAvailableAgents = async (firestore: Firestore): Promise<User[]> => {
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

export const updateUser = async (firestore: Firestore, userId: string, data: Partial<User>): Promise<void> => {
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

export const createNewAuthUserAndFirestoreDoc = async (firestore: Firestore, authInstance: any, userData: any): Promise<void> => {
  const { firebaseConfig } = await import('@/lib/firebase-config');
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
    await createUserDocument(firestore, newUserForDb);

  } catch (error) {
    // Re-throw the error so the UI can catch it and display a message
    console.error("Error in createNewAuthUserAndFirestoreDoc:", error);
    throw error;
  } finally {
    // 3. Clean up the temporary app instance
    await deleteApp(tempApp);
  }
};

export const processAgentPayout = async (firestore: Firestore, agentId: string): Promise<void> => {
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

// =================================
// == WALLET MANAGEMENT FUNCTIONS ==
// =================================
export const topUpUserWallet = async (firestore: Firestore, userId: string, amount: number): Promise<void> => {
  if (!firestore) throw new Error("Firestore not initialized");
  if (!userId) throw new Error("User ID is required.");
  if (amount <= 0) throw new Error("Top-up amount must be positive.");

  const userDocRef = doc(firestore, 'users', userId);

  try {
    await updateDoc(userDocRef, {
      walletBalance: increment(amount),
    });
    console.log(`[DB] Successfully topped up wallet for user ${userId} by $${amount}`);
  } catch (error: any) {
    console.error(`[DB] Error topping up wallet for user ${userId}:`, error);
    const permissionError = new FirestorePermissionError({
      path: userDocRef.path,
      operation: 'update',
      requestResourceData: { walletBalance: `increment(${amount})` },
    });
    errorEmitter.emit('permission-error', permissionError);
    throw error;
  }
};


// === NEW RESTAURANT-FOCUSED FUNCTIONS ===

export const getRestaurantByOwnerId = async (firestore: Firestore, ownerId: string): Promise<Restaurant | null> => {
  if (!firestore || !ownerId) return null;
  const restaurantsCol = collection(firestore, 'restaurants');
  const q = query(restaurantsCol, where('ownerId', '==', ownerId), limit(1));
  const snapshot = await getDocs(q);
  if (snapshot.empty) {
    return null;
  }
  return transformDocument<Restaurant>(snapshot.docs[0]);
};

export const getRestaurantsByOwnerId = async (firestore: Firestore, ownerId: string): Promise<Restaurant[]> => {
  if (!firestore || !ownerId) return [];
  const restaurantsCol = collection(firestore, 'restaurants');
  const q = query(restaurantsCol, where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);
  if (snapshot.empty) {
    return [];
  }
  return transformDocuments<Restaurant>(snapshot.docs);
};


export const createRestaurantApplication = async (firestore: Firestore, applicationData: Omit<RestaurantApplication, 'id' | 'status' | 'createdAt'>): Promise<void> => {
  if (!firestore) {
    throw new Error('Firestore not initialized');
  }
  
  const newApplication: Omit<RestaurantApplication, 'id'> = {
    ...applicationData,
    latitude: applicationData.latitude || null,
    longitude: applicationData.longitude || null,
    status: 'pending',
    createdAt: new Date(),
  };

  try {
    const applicationsCol = collection(firestore, 'restaurant_applications');
    await addDoc(applicationsCol, newApplication);
    console.log("[DB] Successfully submitted restaurant application.");
  } catch (error) {
    console.error("[DB] Error submitting restaurant application:", error);
    throw error;
  }
};

export const getPendingRestaurantApplications = async (firestore: Firestore): Promise<RestaurantApplication[]> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for getPendingRestaurantApplications.');
    return [];
  }
  try {
    const applicationsCol = collection(firestore, 'restaurant_applications');
    // Simplified query to avoid needing a composite index. Sorting is now done on the client.
    const q = query(applicationsCol, where('status', '==', 'pending'));
    const snapshot = await getDocs(q);
    return transformDocuments<RestaurantApplication>(snapshot.docs);
  } catch (error) {
    console.error("Error fetching pending applications:", error);
    throw error;
  }
};

export const getApplicationById = async (firestore: Firestore, id: string): Promise<RestaurantApplication | null> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for getApplicationById.');
    return null;
  }
  if (!id) {
    console.error('[DB] getApplicationById: id is undefined or empty');
    return null;
  }
  try {
    const appDocRef = doc(firestore, 'restaurant_applications', id);
    const appSnap = await getDoc(appDocRef);
    return transformDocument<RestaurantApplication>(appSnap);
  } catch (error) {
    console.error(`[DB] Error fetching application with ID ${id}:`, error);
    return null;
  }
};

export const updateRestaurantApplicationStatus = async (firestore: Firestore, applicationId: string, status: 'approved' | 'rejected'): Promise<void> => {
  if (!firestore) throw new Error('Firestore not initialized');
  if (!applicationId) throw new Error('Application ID is required.');
  
  const appDocRef = doc(firestore, 'restaurant_applications', applicationId);
  await updateDoc(appDocRef, {
    status: status,
    updatedAt: Timestamp.now(),
  });
};

/**
 * Approves an application by linking it to an existing or newly created user.
 * This function intelligently handles whether the applicant is a new user or an existing one.
 * @param application The original application data.
 * @param restaurantData The final restaurant data from the form.
 * @returns The newly created restaurant object.
 */
export const approveApplicationAndCreateRestaurant = async (
  firestore: Firestore,
  application: RestaurantApplication,
  restaurantData: Omit<Restaurant, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<Restaurant> => {
  const { firebaseConfig } = await import('@/lib/firebase-config');
  if (!application.id || !application.email) {
    throw new Error("Application ID and email are required for approval.");
  }

  // This is the most reliable way to check for a user without the Admin SDK,
  // assuming the firestore.rules allow the admin to `list` users.
  const allUsers = await getAllUsers(firestore);
  const existingUser = allUsers.find(u => u.email === application.email);

  const batch = writeBatch(firestore);
  let ownerId: string;
  let isNewUser = !existingUser;

  if (existingUser) {
    console.log(`[DB] Found existing user for email ${application.email}. UID: ${existingUser.uid}`);
    ownerId = existingUser.uid;
  } else {
    // If user profile is not in Firestore, we must try to create a new Auth user.
    // This part can fail if the user is a "ghost" (in Auth, but not Firestore).
    const tempAppName = `approval-app-${Date.now()}`;
    const tempApp = initializeApp(firebaseConfig, tempAppName);
    const tempAuth = getAuth(tempApp);
    
    try {
      console.log("[DB] No user profile found. Attempting to create new Auth user for:", application.email);
      // Set the applicant's email as their temporary password.
      const tempPassword = application.email;
      const userCredential = await createUserWithEmailAndPassword(tempAuth, application.email, tempPassword);
      ownerId = userCredential.user.uid;
    } catch (error: any) {
      // This is the critical error case.
      if (error.code === 'auth/email-already-in-use') {
        throw new Error("This applicant's email is already in use by an authenticated account, but their user profile could not be found. Please create the user profile manually in the 'Users' section before approving.");
      }
      // Re-throw other creation errors
      throw new Error(`Failed to create new user account: ${error.message}`);
    } finally {
      // Clean up the temporary app instance
      await deleteApp(tempApp);
    }
  }

  // --- ATOMIC BATCH WRITE ---
  const restaurantDocRef = doc(collection(firestore, 'restaurants'));
  const userDocRef = doc(firestore, 'users', ownerId);
  const appDocRef = doc(firestore, 'restaurant_applications', application.id);

  // 1. Create the new restaurant document
  const newRestaurantDocData: Omit<Restaurant, 'id'> = {
    ...restaurantData,
    ownerId: ownerId,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  batch.set(restaurantDocRef, newRestaurantDocData);
  
  // 2. Create or update the user document
  if (isNewUser) {
    // If it's a new user, create their full profile document
    const newUserForDb: User = {
      uid: ownerId,
      customId: generateCustomId('USR'),
      email: application.email,
      fullName: application.ownerName,
      phone: application.phone,
      createdAt: new Date(),
      role: 'restaurant',
      restaurantId: restaurantDocRef.id,
    };
    batch.set(userDocRef, newUserForDb);
  } else {
    // If user already existed, update their role and link them to the new restaurant
    batch.update(userDocRef, {
      role: 'restaurant',
      restaurantId: restaurantDocRef.id,
      fullName: application.ownerName, // Also update their name from the application
    });
  }
  
  // 3. Update the application to mark it as approved
  batch.update(appDocRef, {
    status: 'approved',
    updatedAt: Timestamp.now(),
    assignedUserId: ownerId,
  });

  try {
    await batch.commit();
    console.log(`[DB] Batch commit successful. Restaurant ID: ${restaurantDocRef.id}, Owner ID: ${ownerId}.`);
    const newRestaurant = { ...newRestaurantDocData, id: restaurantDocRef.id };
    return newRestaurant;
  } catch (error) {
    console.error("[DB] Final batch commit failed in approveApplicationAndCreateRestaurant:", error);
    throw new Error('An unexpected error occurred during the final step of the approval process.');
  }
};

// ===================================
// == NEW REVIEW SYSTEM FUNCTIONS ==
// ===================================

export const submitReview = async (firestore: Firestore, reviewData: Omit<Review, 'id' | 'createdAt'>): Promise<Review> => {
    if (!firestore) throw new Error("Firestore not initialized");

    const restaurantRef = doc(firestore, 'restaurants', reviewData.restaurantId);
    const agentRef = reviewData.agentId ? doc(firestore, 'users', reviewData.agentId) : null;
    const orderRef = doc(firestore, 'orders', reviewData.orderId);
    const reviewRef = doc(collection(firestore, 'reviews'));

    const newReviewData: Omit<Review, 'id'> = {
        ...reviewData,
        createdAt: new Date(),
        isModerated: false,
        isVisible: true,
    };

    try {
        const newReview = await runTransaction(firestore, async (transaction) => {
            // 1. Read existing documents
            const restaurantSnap = await transaction.get(restaurantRef);
            if (!restaurantSnap.exists()) {
                throw new Error("Restaurant not found.");
            }
            const restaurantData = restaurantSnap.data() as Restaurant;

            const agentSnap = agentRef ? await transaction.get(agentRef) : null;
            if (agentRef && (!agentSnap || !agentSnap.exists())) {
                 console.warn(`Agent ${reviewData.agentId} not found, proceeding without agent rating.`);
            }
            const agentData = agentSnap?.data() as User | undefined;

            // 2. Prepare new review document
            transaction.set(reviewRef, newReviewData);

            // 3. Update restaurant's average rating
            const oldRatingTotal = (restaurantData.rating || 0) * (restaurantData.reviewCount || 0);
            const newReviewCount = (restaurantData.reviewCount || 0) + 1;
            const newAverageRating = (oldRatingTotal + reviewData.restaurantRating) / newReviewCount;
            
            transaction.update(restaurantRef, {
                rating: newAverageRating,
                reviewCount: increment(1)
            });

            // 4. Update agent's average rating (if applicable)
            if (agentRef && agentData && reviewData.agentRating) {
                 const oldAgentRatingTotal = (agentData.rating || 0) * (agentData.reviewCount || 0);
                 const newAgentReviewCount = (agentData.reviewCount || 0) + 1;
                 const newAgentAverageRating = (oldAgentRatingTotal + reviewData.agentRating) / newAgentReviewCount;
                 transaction.update(agentRef, {
                    rating: newAgentAverageRating,
                    reviewCount: increment(1)
                 });
            }

            // 5. Mark the order as reviewed
            transaction.update(orderRef, { hasBeenReviewed: true });
            
            return { id: reviewRef.id, ...newReviewData };
        });

        console.log(`[DB] Successfully submitted review and updated ratings in transaction.`);
        return newReview as Review;

    } catch (error: any) {
        console.error("Error in submitReview transaction: ", error);
        // Create a contextual error for debugging security rules
        const permissionError = new FirestorePermissionError({
            path: `Transaction failed. Potential issue with 'reviews' create or document updates.`,
            operation: 'create', // The primary operation is creating a review
            requestResourceData: newReviewData, // Provide data for debugging
        });
        errorEmitter.emit('permission-error', permissionError);
        // Re-throw the original error to be caught by the calling function's catch block
        throw error;
    }
};


export const addReviewResponse = async (firestore: Firestore, reviewId: string, responseText: string): Promise<void> => {
  if (!firestore) throw new Error("Firestore not initialized");
  if (!reviewId || !responseText) throw new Error("Review ID and response text are required.");

  const reviewRef = doc(firestore, 'reviews', reviewId);
  const responseData = {
    response: responseText,
    responseAt: Timestamp.now(),
  };

  // In a real app, security rules would verify that the user is the restaurant owner.
  const updatePromise = updateDoc(reviewRef, responseData);
    
  updatePromise
    .then(() => {
        console.log(`[DB] Successfully added response to review ${reviewId}`);
    })
    .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: reviewRef.path,
            operation: 'update',
            requestResourceData: responseData,
        });
        errorEmitter.emit('permission-error', permissionError);
    });
  
  await updatePromise;
};


export const getReviewForOrder = async (firestore: Firestore, orderId: string): Promise<Review | null> => {
  if (!firestore) return null;
  try {
    const reviewsCol = collection(firestore, 'reviews');
    const q = query(reviewsCol, where('orderId', '==', orderId), limit(1));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return null;
    }
    return transformDocument<Review>(snapshot.docs[0]);
  } catch (error) {
    console.error(`Error fetching review for order ${orderId}:`, error);
    // Don't throw here, just return null so the UI can handle it gracefully.
    return null;
  }
};

export const getReviewsForRestaurant = async (firestore: Firestore, restaurantId: string): Promise<Review[]> => {
  if (!firestore) return [];
  const reviewsCol = collection(firestore, 'reviews');
  const q = query(reviewsCol, where('restaurantId', '==', restaurantId), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return transformDocuments<Review>(snapshot.docs);
};


export const getRecentReviews = async (firestore: Firestore, count: number = 5): Promise<Review[]> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for getRecentReviews.');
    return [];
  }
  try {
    const reviewsCol = collection(firestore, 'reviews');
    const q = query(reviewsCol, orderBy('createdAt', 'desc'), limit(count));
    const snapshot = await getDocs(q);
    return transformDocuments<Review>(snapshot.docs);
  } catch (error) {
    console.error("Error fetching recent reviews:", error);
    return []; // Return empty array on error
  }
};

// ===================================
// == NEW AGENT ONBOARDING FUNCTIONS ==
// ===================================

export const createAgentApplication = async (firestore: Firestore, applicationData: Omit<AgentApplication, 'id' | 'status' | 'createdAt'>): Promise<void> => {
  if (!firestore) {
    throw new Error('Firestore not initialized');
  }
  
  const newApplication: Omit<AgentApplication, 'id'> = {
    ...applicationData,
    status: 'pending',
    createdAt: new Date(),
  };

  try {
    const applicationsCol = collection(firestore, 'agent_applications');
    await addDoc(applicationsCol, newApplication);
    console.log("[DB] Successfully submitted agent application.");
  } catch (error) {
    console.error("[DB] Error submitting agent application:", error);
    throw error;
  }
};

export const getAgentApplications = async (firestore: Firestore): Promise<AgentApplication[]> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for getAgentApplications.');
    return [];
  }
  try {
    const applicationsCol = collection(firestore, 'agent_applications');
    const q = query(applicationsCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return transformDocuments<AgentApplication>(snapshot.docs);
  } catch (error) {
    console.error("Error fetching agent applications:", error);
    throw error;
  }
};


// ===================================
// == NEW ADDRESS BOOK FUNCTIONS ==
// ===================================

export const addUserAddress = async (firestore: Firestore, userId: string, addressData: Omit<Address, 'id' | 'userId' | 'createdAt'>): Promise<Address> => {
  if (!firestore) throw new Error("Firestore not initialized");

  const newAddressData = {
    ...addressData,
    userId: userId,
    createdAt: Timestamp.now(),
  };

  const addressCol = collection(firestore, `users/${userId}/addresses`);
  const docRefPromise = addDoc(addressCol, newAddressData);

  docRefPromise.catch(async (serverError) => {
    const permissionError = new FirestorePermissionError({
      path: addressCol.path,
      operation: 'create',
      requestResourceData: newAddressData,
    });
    errorEmitter.emit('permission-error', permissionError);
  });
  
  const docRef = await docRefPromise;
  console.log(`[DB] Successfully added new address ${docRef.id} for user ${userId}`);
  return { id: docRef.id, ...newAddressData, createdAt: (newAddressData.createdAt as Timestamp).toDate() };
};

export const getUserAddresses = async (firestore: Firestore, userId: string): Promise<Address[]> => {
  if (!firestore) {
    console.error('[DB] Firestore instance is not available for getUserAddresses.');
    return [];
  }
  try {
    const addressCol = collection(firestore, `users/${userId}/addresses`);
    const q = query(addressCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return transformDocuments<Address>(snapshot.docs);
  } catch (error) {
    console.error(`Error fetching addresses for user ${userId}:`, error);
    throw error;
  }
};
