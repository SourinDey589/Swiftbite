
'use server';
/**
 * @fileOverview A secure flow for restaurant owners to update order statuses.
 */
import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getDoc, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { firestore } from '@/lib/firebase-config';
import type { OrderStatus, Restaurant } from '@/types';
import { orderStatusList } from '@/types';

// The input type is exported for use on the client.
export type UpdateOrderStatusInput = z.infer<typeof UpdateOrderStatusInputSchema>;

// The schema itself is defined here but NOT exported.
const UpdateOrderStatusInputSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required.'),
  newStatus: z.enum(orderStatusList as [string, ...string[]]),
  restaurantId: z.string().min(1, 'Restaurant ID is required.'),
  ownerId: z.string().min(1, 'Owner ID is required.'), // The UID of the user making the request
});

// Define the main function that will be called from the client
export async function updateOrderStatus(input: UpdateOrderStatusInput): Promise<{ success: boolean; message: string }> {
  return updateOrderStatusFlow(input);
}

// Define the Genkit flow
const updateOrderStatusFlow = ai.defineFlow(
  {
    name: 'updateOrderStatusFlow',
    inputSchema: UpdateOrderStatusInputSchema,
    outputSchema: z.object({ success: z.boolean(), message: z.string() }),
  },
  async (input) => {
    try {
      // Step 1: Verify the user owns the restaurant.
      // This is a crucial security check that runs on the server.
      const restaurantDocRef = doc(firestore, 'restaurants', input.restaurantId);
      const restaurantSnap = await getDoc(restaurantDocRef);

      if (!restaurantSnap.exists()) {
        throw new Error('Restaurant not found.');
      }

      const restaurantData = restaurantSnap.data() as Restaurant;
      if (restaurantData.ownerId !== input.ownerId) {
        // If the UID of the person making the request doesn't match the ownerId on the restaurant document, deny the request.
        throw new Error('You do not have permission to modify orders for this restaurant.');
      }

      // Step 2: If verification passes, update the order document.
      const orderDocRef = doc(firestore, 'orders', input.orderId);
      const orderSnap = await getDoc(orderDocRef);

      if (!orderSnap.exists() || orderSnap.data().restaurantId !== input.restaurantId) {
          throw new Error('Order not found or it does not belong to this restaurant.');
      }
      
      await updateDoc(orderDocRef, {
        status: input.newStatus,
        updatedAt: Timestamp.now(),
      });

      return { success: true, message: `Order status successfully updated to ${input.newStatus}.` };
    } catch (error: any) {
      console.error('Error in updateOrderStatusFlow:', error);
      // We explicitly throw a new Error to ensure a clean, simple error message is sent to the client.
      // This prevents complex, un-serializable Firebase error objects from causing crashes.
      throw new Error(error.message || 'An unexpected error occurred while updating the order status.');
    }
  }
);
