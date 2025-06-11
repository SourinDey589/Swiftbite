
'use server';

/**
 * @fileOverview An AI agent that recommends dishes based on user preferences and order history.
 *
 * - recommendDishes - A function that handles the dish recommendation process.
 * - RecommendDishesInput - The input type for the recommendDishes function.
 * - RecommendDishesOutput - The return type for the recommendDishes function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RecommendDishesInputSchema = z.object({
  userPreferences: z
    .string()
    .describe('A description of the user food preferences.'),
  orderHistory: z
    .string()
    .describe('The user past order history.'),
});
export type RecommendDishesInput = z.infer<typeof RecommendDishesInputSchema>;

const RecommendDishesOutputSchema = z.object({
  recommendedDishes: z
    .array(z.string())
    .describe('A list of recommended dishes based on user preferences and order history. Each element in the array should be a dish name.'),
});
export type RecommendDishesOutput = z.infer<typeof RecommendDishesOutputSchema>;

export async function recommendDishes(input: RecommendDishesInput): Promise<RecommendDishesOutput> {
  return recommendDishesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'recommendDishesPrompt',
  input: {schema: RecommendDishesInputSchema},
  output: {schema: RecommendDishesOutputSchema},
  prompt: `You are a food recommendation expert. Based on the user's preferences and past order history, you will recommend a list of specific dish names that the user might enjoy.

User Preferences: {{{userPreferences}}}
Order History: {{{orderHistory}}}

Recommend some dishes. Please ensure your response is a JSON array of strings, where each string is a dish name. For example: ["Spicy Tuna Roll", "Chicken Pad Thai", "Margherita Pizza"].
`,
});

const recommendDishesFlow = ai.defineFlow(
  {
    name: 'recommendDishesFlow',
    inputSchema: RecommendDishesInputSchema,
    outputSchema: RecommendDishesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output || !output.recommendedDishes) {
      // Handle cases where the model might not return the expected structure,
      // though the refined prompt and output schema should make this less likely.
      console.warn('AI did not return recommended dishes in the expected format.', output);
      return { recommendedDishes: [] };
    }
    return output;
  }
);
