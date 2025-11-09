
'use server';
/**
 * @fileOverview An AI agent that helps users search for food by brainstorming related dish names.
 *
 * - foodSearch - A function that handles the food search process.
 * - FoodSearchInput - The input type for the foodSearch function.
 * - FoodSearchOutput - The return type for the foodSearch function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const FoodSearchInputSchema = z.object({
  query: z.string().describe('The user\'s search query for a food item or cuisine.'),
});
export type FoodSearchInput = z.infer<typeof FoodSearchInputSchema>;

const FoodSearchOutputSchema = z.object({
  dishNames: z
    .array(z.string())
    .describe('A list of 5-10 specific dish names that are highly relevant to the user\'s search query. This list should be creative and cover popular variations.'),
});
export type FoodSearchOutput = z.infer<typeof FoodSearchOutputSchema>;

export async function foodSearch(input: FoodSearchInput): Promise<FoodSearchOutput> {
  return foodSearchFlow(input);
}

const foodSearchFlow = ai.defineFlow(
  {
    name: 'foodSearchFlow',
    inputSchema: FoodSearchInputSchema,
    outputSchema: FoodSearchOutputSchema,
  },
  async (input) => {
    const prompt = `You are a food search expert for a delivery app. A user is searching for "{{query}}". 
    
    Your task is to brainstorm a list of 5-10 specific, popular, and relevant dish names that a user might be looking for when they type this query.
    
    For example:
    - If the query is "pizza", you might suggest: ["Margherita Pizza", "Pepperoni Pizza", "BBQ Chicken Pizza", "Veggie Pizza", "Sicilian Pizza", "Mushroom Pizza"].
    - If the query is "wings", you might suggest: ["Buffalo Wings", "Spicy Chicken Wings", "BBQ Wings", "Garlic Parmesan Wings", "Honey Garlic Wings"].
    - If the query is "vegan pasta", you might suggest: ["Vegan Spaghetti Bolognese", "Pasta Primavera", "Vegan Pesto Pasta", "Avocado Pasta"].
    - If the query is "milkshake", you might suggest: ["Chocolate Milkshake", "Vanilla Milkshake", "Strawberry Milkshake", "Oreo Shake", "Banana Shake"].

    Focus on being specific and creative. Your entire response MUST be a valid JSON object with a single key "dishNames" containing an array of strings.`;

    const { output } = await ai.generate({
      prompt: prompt,
      config: {
        temperature: 0.5,
      },
      output: {
        format: 'json',
        schema: FoodSearchOutputSchema,
      }
    });
    
    if (!output || !output.dishNames) {
      console.warn('AI did not return dish names in the expected format.', output);
      return { dishNames: [] };
    }

    // Also include the original query in the search terms
    const finalDishNames = Array.from(new Set([input.query, ...output.dishNames]));

    return { dishNames: finalDishNames };
  }
);
