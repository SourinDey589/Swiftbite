
'use server';
/**
 * @fileOverview A secure flow for creating table bookings.
 * This flow handles conflict checks on the server to prevent security rule violations.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { firestore, Timestamp } from '@/lib/firebase-config';
import {
  collection,
  query,
  where,
  runTransaction,
  doc,
} from 'firebase/firestore';


// Define input schema for the flow
export const CreateBookingInputSchema = z.object({
  restaurantId: z.string(),
  userId: z.string(),
  tableId: z.string(),
  tableName: z.string(),
  bookingDate: z.date(),
  numberOfGuests: z.number(),
});
export type CreateBookingInput = z.infer<typeof CreateBookingInputSchema>;

// Define output schema for the flow
const CreateBookingOutputSchema = z.object({
  id: z.string(),
  restaurantId: z.string(),
  userId: z.string(),
  tableId: z.string(),
  tableName: z.string(),
  bookingDate: z.date(),
  numberOfGuests: z.number(),
  status: z.enum(['confirmed', 'cancelled', 'completed']),
  createdAt: z.date(),
});
export type CreateBookingOutput = z.infer<typeof CreateBookingOutputSchema>;

// The exported function that the client will call
export async function createBookingFlow(
  input: CreateBookingInput
): Promise<CreateBookingOutput> {
  return createBookingInternalFlow(input);
}

// Define the Genkit flow
const createBookingInternalFlow = ai.defineFlow(
  {
    name: 'createBookingFlow',
    inputSchema: CreateBookingInputSchema,
    outputSchema: CreateBookingOutputSchema,
  },
  async (bookingData) => {
    if (!firestore) throw new Error('Firestore not initialized');

    try {
      const createdBooking = await runTransaction(firestore, async (transaction) => {
        const bookingsCol = collection(firestore, 'table_bookings');

        // This query now runs securely on the server with backend permissions.
        const conflictQuery = query(
          bookingsCol,
          where('restaurantId', '==', bookingData.restaurantId),
          where('tableId', '==', bookingData.tableId),
          where('bookingDate', '==', Timestamp.fromDate(bookingData.bookingDate)),
          where('status', '==', 'confirmed')
        );

        const conflictingDocsSnap = await transaction.get(conflictQuery);

        if (!conflictingDocsSnap.empty) {
          throw new Error(
            'This table is already booked for the selected time. Please choose another slot.'
          );
        }

        const docRef = doc(collection(firestore, 'table_bookings'));
        const newBookingData = {
          ...bookingData,
          createdAt: Timestamp.now(),
          status: 'confirmed' as const,
        };

        transaction.set(docRef, newBookingData);

        return {
          ...bookingData,
          id: docRef.id,
          createdAt: new Date(), // Return a JS Date object
          status: 'confirmed' as const,
        };
      });

      return createdBooking;
    } catch (error: any) {
      if (error && typeof error.message === 'string') {
        throw new Error(error.message);
      }
      console.error('Unknown error during booking transaction:', error);
      throw new Error(
        'An unknown server error occurred while trying to book the table.'
      );
    }
  }
);
