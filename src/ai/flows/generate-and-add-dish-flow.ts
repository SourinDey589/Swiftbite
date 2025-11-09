
'use server';
/**
 * @fileOverview An AI agent that generates a single dish and adds it to a default restaurant.
 *
 * - generateAndAddDish - A function that handles the dynamic dish creation and database update.
 * - GenerateAndAddDishInput - The input type for the function.
 * - GenerateAndAddDishOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getRestaurants, updateRestaurant } from '@/data/db';
import { foodCategories, type MenuItem } from '@/types';

// This schema should match the fields the AI is expected to generate.
const GeneratedMenuItemSchema = z.object({
  name: z.string(),
  description: z.string(),
  price: z.number().describe("A realistic price for the dish in USD. E.g., 8.99."),
  category: z.enum(foodCategories as [string, ...string[]]).describe("A suitable category for the dish from the provided list."),
  imageUrl: z.string().url(),
  'data-ai-hint': z.string(),
  isVegetarian: z.boolean().describe("Whether the dish is vegetarian."),
  rating: z.number().min(3.5).max(5).describe("A plausible high rating between 3.5 and 5."),
  portionSize: z.string(),
  flavorProfile: z.string(),
});

export const GenerateAndAddDishInputSchema = z.object({
  dishName: z.string().describe('The name of the dish the user searched for.'),
});
export type GenerateAndAddDishInput = z.infer<typeof GenerateAndAddDishInputSchema>;

export const GenerateAndAddDishOutputSchema = z.object({
  createdDish: GeneratedMenuItemSchema.extend({
      id: z.string(),
      restaurantId: z.string(),
  }).nullable(),
});
export type GenerateAndAddDishOutput = z.infer<typeof GenerateAndAddDishOutputSchema>;


export async function generateAndAddDish(input: GenerateAndAddDishInput): Promise<GenerateAndAddDishOutput> {
    return generateAndAddDishFlow(input);
}


const generateAndAddDishFlow = ai.defineFlow(
  {
    name: 'generateAndAddDishFlow',
    inputSchema: GenerateAndAddDishInputSchema,
    outputSchema: GenerateAndAddDishOutputSchema,
  },
  async (input) => {
    // 1. Find a default restaurant to add the dish to.
    // In a real app, this might be a test restaurant or based on location.
    const allRestaurants = await getRestaurants();
    const defaultRestaurant = allRestaurants.find(r => r.isActive && r.verificationStatus === 'approved');

    if (!defaultRestaurant) {
        console.error("No active/approved restaurant found to add a generated dish.");
        return { createdDish: null };
    }
    
    // 2. Generate the single dish using an AI prompt.
    const promptText = `You are a creative chef. A user searched for "${input.dishName}" but nothing was found. 
    Generate a single, appealing menu item based on this search.
    
    For the item, provide:
    - name: A marketable name for "${input.dishName}".
    - description: An appealing description.
    - price: A realistic price in USD.
    - category: A suitable category. You MUST choose from this list: ${foodCategories.join(', ')}.
    - imageUrl: Use https://placehold.co with appropriate dimensions (e.g., 400x300.png). Do NOT add text to the URL.
    - data-ai-hint: 1-2 keywords for finding a real image later.
    - isVegetarian: Whether the dish is vegetarian.
    - rating: A plausible high rating between 3.5 and 5.0.
    - portionSize: A typical serving size.
    - flavorProfile: A short, descriptive phrase.

    Your entire response MUST be only a valid JSON object matching this structure:
    { "name": "string", "description": "string", ... }
    `;

    const { text } = await ai.generate({
        prompt: promptText,
        config: {
            temperature: 0.8,
            responseMimeType: 'application/json'
        }
    });

    let createdDish: MenuItem | null = null;
    try {
        let jsonText = text;
        const jsonStartIndex = jsonText.indexOf('{');
        const jsonEndIndex = jsonText.lastIndexOf('}');
        if (jsonStartIndex === -1 || jsonEndIndex === -1) {
            throw new Error("No valid JSON object found in the AI response.");
        }
        jsonText = jsonText.substring(jsonStartIndex, jsonEndIndex + 1);

        const parsedJson = JSON.parse(jsonText);
        const validationResult = GeneratedMenuItemSchema.safeParse(parsedJson);

        if (!validationResult.success) {
            console.error("AI output for generated dish failed Zod validation:", validationResult.error.flatten());
            throw new Error("AI returned data in an unexpected format.");
        }

        // 3. Add the generated dish to the default restaurant's menu.
        const newMenuItem: MenuItem = {
            ...validationResult.data,
            id: `menu-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            restaurantId: defaultRestaurant.id,
        };

        const updatedMenu = [...(defaultRestaurant.menu || []), newMenuItem];
        await updateRestaurant(defaultRestaurant.id, { menu: updatedMenu });
        
        console.log(`Successfully generated and added '${newMenuItem.name}' to restaurant '${defaultRestaurant.name}'.`);
        createdDish = newMenuItem;

    } catch (e: any) {
        console.error("Error in generateAndAddDishFlow:", e);
        // We will return null if any part of this process fails.
        return { createdDish: null };
    }

    return { createdDish };
  }
);
