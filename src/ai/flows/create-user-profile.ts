
'use server';
/**
 * @fileOverview A server action to securely create a user profile document in Firestore.
 *
 * - createUserProfile - A function that handles the user profile creation.
 * - CreateUserProfileInput - The input type for the createUserProfile function.
 */

import { z } from 'zod';
import { createUserDocument } from '@/data/db';
import type { User } from '@/types';

// Use Zod for input validation, which is good practice for server actions.
const CreateUserProfileInputSchema = z.object({
  uid: z.string().describe("The Firebase Auth UID of the new user."),
  email: z.string().email().describe("The user's email address."),
  fullName: z.string().describe("The user's full name."),
  phone: z.string().describe("The user's phone number."),
});
export type CreateUserProfileInput = z.infer<typeof CreateUserProfileInputSchema>;

export async function createUserProfile(input: CreateUserProfileInput): Promise<{ success: boolean }> {
  // Validate input on the server
  const validation = CreateUserProfileInputSchema.safeParse(input);
  if (!validation.success) {
    console.error('Invalid input for createUserProfile:', validation.error);
    throw new Error('Invalid input for creating user profile.');
  }

  console.log('[Server Action] Starting to create user profile for UID:', input.uid);
  try {
    const newUserForDb: User = {
      uid: input.uid,
      email: input.email,
      fullName: input.fullName,
      phone: input.phone,
      createdAt: new Date(),
      role: 'customer',
    };

    // This function will now be executed on the server.
    await createUserDocument(newUserForDb);

    console.log('[Server Action] Successfully created user profile for UID:', input.uid);
    return { success: true };
  } catch (error) {
    console.error('[Server Action] Error creating user profile:', error);
    // Throw the error to be caught by the client, which will display a generic message.
    throw new Error('Failed to create user profile in Firestore.');
  }
}
