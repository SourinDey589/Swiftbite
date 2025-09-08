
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

// The schema is now internal to the file.
const UpdateOrderStatusInputSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required.'),
  newStatus: z.enum(orderStatusList as [string, ...string[]]),
  restaurantId: z.string().min(1, 'Restaurant ID is required.'),
  ownerId: z.string().min(1, 'Owner ID is required.'), // The UID of the user making the request
});

// The input type is exported for use on the client.
export type UpdateOrderStatusInput = z.infer<typeof UpdateOrderStatusInputSchema>;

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
      // Security is now handled by Firestore rules.
      // The rule should check if the request.auth.uid matches the ownerId of the restaurant
      // document associated with the order being updated.

      const orderDocRef = doc(firestore, 'orders', input.orderId);
      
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
