'use server';
/**
 * @fileOverview A flow to securely create a user profile document in Firestore.
 *
 * - createUserProfile - A function that handles the user profile creation.
 * - CreateUserProfileInput - The input type for the createUserProfile function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { createUserDocument } from '@/data/db';
import type { User } from '@/types';

export const CreateUserProfileInputSchema = z.object({
  uid: z.string().describe("The Firebase Auth UID of the new user."),
  email: z.string().email().describe("The user's email address."),
  fullName: z.string().describe("The user's full name."),
  phone: z.string().describe("The user's phone number."),
});
export type CreateUserProfileInput = z.infer<typeof CreateUserProfileInputSchema>;

export async function createUserProfile(input: CreateUserProfileInput): Promise<{success: boolean}> {
  return createUserProfileFlow(input);
}

const createUserProfileFlow = ai.defineFlow(
  {
    name: 'createUserProfileFlow',
    inputSchema: CreateUserProfileInputSchema,
    outputSchema: z.object({ success: z.boolean() }),
  },
  async (input) => {
    console.log('[Flow] Starting to create user profile for UID:', input.uid);
    try {
      const newUserForDb: User = {
        uid: input.uid,
        email: input.email,
        fullName: input.fullName,
        phone: input.phone,
        createdAt: new Date(),
        role: 'customer',
      };

      // This function will now be executed in the server-side context of the flow,
      // which should have the necessary permissions.
      await createUserDocument(newUserForDb);

      console.log('[Flow] Successfully created user profile for UID:', input.uid);
      return { success: true };
    } catch (error) {
        console.error('[Flow] Error creating user profile:', error);
        // Throw the error to be caught by the client, which will display a generic message.
        throw new Error('Failed to create user profile in Firestore.');
    }
  }
);
