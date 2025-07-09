
'use server';
/**
 * @fileOverview A privileged flow to create a user profile document in Firestore.
 * This flow runs on the server with elevated permissions to bypass client-side security rules.
 */
import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { createUserDocument } from '@/data/db';
import type { User } from '@/types';

// Define the schema for the input of our flow.
const CreateUserProfileInputSchema = z.object({
  uid: z.string().describe("The Firebase Auth UID of the new user."),
  email: z.string().email().describe("The user's email address."),
  fullName: z.string().describe("The user's full name."),
  phone: z.string().describe("The user's phone number."),
});
export type CreateUserProfileInput = z.infer<typeof CreateUserProfileInputSchema>;

// Define the schema for the output of our flow.
const CreateUserProfileOutputSchema = z.object({
    success: z.boolean(),
});
export type CreateUserProfileOutput = z.infer<typeof CreateUserProfileOutputSchema>;


// Define the Genkit flow. This runs on the server with service account credentials,
// which have the necessary permissions to write to the database.
const createUserProfileFlow = ai.defineFlow(
  {
    name: 'createUserProfileFlow',
    inputSchema: CreateUserProfileInputSchema,
    outputSchema: CreateUserProfileOutputSchema,
  },
  async (input) => {
    console.log('[Flow:createUserProfile] Starting to create user profile for UID:', input.uid);
    try {
      const newUserForDb: User = {
        uid: input.uid,
        email: input.email,
        fullName: input.fullName,
        phone: input.phone,
        createdAt: new Date(),
        role: 'customer',
      };
      
      // This database function is now executed with the flow's server-side permissions.
      await createUserDocument(newUserForDb);

      console.log('[Flow:createUserProfile] Successfully created user profile for UID:', input.uid);
      return { success: true };

    } catch (error) {
      console.error('[Flow:createUserProfile] Error creating user profile:', error);
      // Re-throw the error so the client-side catch block in the form can handle it.
      throw new Error('The user profile could not be created in the database.');
    }
  }
);

/**
 * An exported async function that wraps the Genkit flow.
 * Client components will call this function, which is a valid Server Action.
 */
export async function createUserProfile(input: CreateUserProfileInput): Promise<CreateUserProfileOutput> {
  return createUserProfileFlow(input);
}
