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
  },
  async (bookingData) => {
    if (!firestore) {
      throw new Error('Firestore is not initialized.');
    }

    try {
      const createdBooking = await runTransaction(firestore, async (transaction) => {
        const bookingsCol = collection(firestore, 'table_bookings');
        const bookingDateTime = new Date(bookingData.bookingDate);

        // Define the time range for checking conflicts (e.g., +/- 2 hours)
        const conflictWindowStart = new Date(bookingDateTime.getTime() - 2 * 60 * 60 * 1000);
        const conflictWindowEnd = new Date(bookingDateTime.getTime() + 2 * 60 * 60 * 1000);

        // Query for any confirmed bookings for the same table within the time window.
        // This query now runs securely on the server with backend permissions.
        const conflictQuery = query(
          bookingsCol,
          where('restaurantId', '==', bookingData.restaurantId),
          where('tableId', '==', bookingData.tableId),
          where('status', '==', 'confirmed'),
          where('bookingDate', '>=', Timestamp.fromDate(conflictWindowStart)),
          where('bookingDate', '<=', Timestamp.fromDate(conflictWindowEnd))
        );

        // This get() runs with the flow's elevated permissions
        const conflictingDocsSnap = await transaction.get(conflictQuery);

        if (!conflictingDocsSnap.empty) {
          // A conflicting booking was found.
          throw new Error(
            'This table is already booked for the selected time. Please choose another slot.'
          );
        }

        // No conflicts found, proceed with creating the booking.
        const newBookingRef = doc(collection(firestore, 'table_bookings'));
        const newBookingData = {
          ...bookingData,
          bookingDate: Timestamp.fromDate(bookingDateTime), // Convert string back to Timestamp for Firestore
          createdAt: Timestamp.now(),
          status: 'confirmed' as const,
        };

        transaction.set(newBookingRef, newBookingData);

        // Return a plain object that matches the CreateBookingOutput schema.
        // Convert Timestamps back to JS Date objects for the client.
        return {
          id: newBookingRef.id,
          restaurantId: bookingData.restaurantId,
          userId: bookingData.userId,
          tableId: bookingData.tableId,
          tableName: bookingData.tableName,
          numberOfGuests: bookingData.numberOfGuests,
          bookingDate: bookingDateTime,
          createdAt: new Date(),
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
