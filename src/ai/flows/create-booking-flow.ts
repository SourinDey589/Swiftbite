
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
import { CreateBookingInput, CreateBookingInputSchema, CreateBookingOutput, CreateBookingOutputSchema } from '@/types';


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
    auth: {
      // By specifying a service account for impersonation, this flow runs with
      // admin-like privileges, allowing it to securely query the bookings
      // collection for conflicts without violating security rules.
      serviceAccount: 'firebase-sa',
    },
  },
  async (bookingData) => {
    if (!firestore) throw new Error('Firestore not initialized');

    try {
      const createdBooking = await runTransaction(firestore, async (transaction) => {
        const bookingsCol = collection(firestore, 'table_bookings');
        
        const bookingDateTime = new Date(bookingData.bookingDate);

        // This query now runs securely on the server with backend permissions.
        const conflictQuery = query(
          bookingsCol,
          where('restaurantId', '==', bookingData.restaurantId),
          where('tableId', '==', bookingData.tableId),
          where('bookingDate', '==', Timestamp.fromDate(bookingDateTime)),
          where('status', '==', 'confirmed')
        );

        // This get() runs with the flow's elevated permissions
        const conflictingDocsSnap = await transaction.get(conflictQuery);

        if (!conflictingDocsSnap.empty) {
          throw new Error(
            'This table is already booked for the selected time. Please choose another slot.'
          );
        }

        const docRef = doc(collection(firestore, 'table_bookings'));
        const newBookingData = {
          ...bookingData,
          bookingDate: Timestamp.fromDate(bookingDateTime), // Convert string back to Timestamp for Firestore
          createdAt: Timestamp.now(),
          status: 'confirmed' as const,
        };

        transaction.set(docRef, newBookingData);

        return {
          id: docRef.id,
          restaurantId: bookingData.restaurantId,
          userId: bookingData.userId,
          tableId: bookingData.tableId,
          tableName: bookingData.tableName,
          numberOfGuests: bookingData.numberOfGuests,
          bookingDate: bookingDateTime, // Return a JS Date object
          createdAt: new Date(), // Return a JS Date object
          status: 'confirmed' as const,
        };
      });

      return createdBooking;
    } catch (error: any) {
      // This robust catch block ensures a clean error message is always thrown.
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
