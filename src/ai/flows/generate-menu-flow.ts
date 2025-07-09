
'use server';
/**
 * @fileOverview An AI agent that generates a sample menu for a restaurant.
 *
 * - generateMenuForRestaurant - A function that handles the menu generation process.
 * - GenerateMenuInput - The input type for the generateMenuForRestaurant function.
 * - GenerateMenuOutput - The return type for the generateMenuForRestaurant function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { foodCategories } from '@/types';

// This schema should match the fields the AI is expected to generate.
// It's a subset of the full MenuItem type.
const GeneratedMenuItemSchema = z.object({
  name: z.string(),
  description: z.string(),
  price: z.number().describe("A realistic price for the dish in USD. E.g., 14.99."),
  category: z.enum(foodCategories as [string, ...string[]]).describe("A suitable category for the dish from the provided list."),
  imageUrl: z.string().url(),
  'data-ai-hint': z.string(),
  isVegetarian: z.boolean().describe("Whether the dish is vegetarian."),
  rating: z.number().min(3.5).max(5).describe("A plausible high rating between 3.5 and 5."),
  portionSize: z.string(),
  flavorProfile: z.string(),
});

const GenerateMenuInputSchema = z.object({
  restaurantName: z.string().describe('The name of the restaurant.'),
  cuisine: z.string().describe('The primary cuisine of the restaurant.'),
});
export type GenerateMenuInput = z.infer<typeof GenerateMenuInputSchema>;

const GenerateMenuOutputSchema = z.object({
  menuItems: z
    .array(GeneratedMenuItemSchema)
    .describe('A list of 5-7 generated menu items for the restaurant.'),
});
export type GenerateMenuOutput = z.infer<typeof GenerateMenuOutputSchema>;

export async function generateMenuForRestaurant(input: GenerateMenuInput): Promise<GenerateMenuOutput> {
  return generateMenuFlow(input);
}

const generateMenuFlow = ai.defineFlow(
  {
    name: 'generateMenuFlow',
    inputSchema: GenerateMenuInputSchema,
    outputSchema: GenerateMenuOutputSchema,
  },
  async (input) => {
    const promptText = `You are a professional menu consultant for a food delivery app. Your task is to create a compelling and realistic starter menu for a new restaurant partner.

Restaurant Name: ${input.restaurantName}
Cuisine: ${input.cuisine}

Generate a list of 5 to 7 menu items that fit the restaurant's concept.
For each item, you must provide: name, description, price, category, imageUrl, data-ai-hint, isVegetarian, rating, portionSize, and flavorProfile.
- The 'name' and 'description' should be appealing and concise.
- 'price' should be a realistic number for a typical delivery restaurant.
- 'rating' should be a high number to make the menu attractive, between 3.5 and 5.0.
- For 'category', you MUST choose one of the following options: ${foodCategories.join(', ')}.
- For 'imageUrl', use placehold.co with appropriate dimensions (e.g., 400x300.png). Do NOT add text to the URL.
- The 'data-ai-hint' should be 1-2 keywords for finding a real image later (e.g., 'margherita pizza').
- The 'portionSize' should be a typical serving size, like 'Serves 1' or '12-inch'.
- The 'flavorProfile' should be a short, descriptive phrase like 'Spicy & Tangy' or 'Rich & Creamy'.

Your entire response MUST be only a valid JSON object that conforms to the following structure:
{
  "menuItems": [
    {
      "name": "string",
      "description": "string",
      "price": 12.99,
      "category": "Pizza",
      "imageUrl": "https://placehold.co/400x300.png",
      "data-ai-hint": "string",
      "isVegetarian": true,
      "rating": 4.5,
      "portionSize": "string",
      "flavorProfile": "string"
    }
  ]
}
`;

    const { text } = await ai.generate({
        prompt: promptText,
        config: {
            temperature: 0.8,
            responseMimeType: 'application/json'
        }
    });

    try {
        let jsonText = text;
        const jsonStartIndex = jsonText.indexOf('{');
        const jsonEndIndex = jsonText.lastIndexOf('}');

        if (jsonStartIndex === -1 || jsonEndIndex === -1) {
            throw new Error("No valid JSON object found in the AI response.");
        }
        
        jsonText = jsonText.substring(jsonStartIndex, jsonEndIndex + 1);

        const parsedJson = JSON.parse(jsonText);
        const validationResult = GenerateMenuOutputSchema.safeParse(parsedJson);

        if (!validationResult.success) {
            console.error("AI output failed Zod validation:", validationResult.error.flatten());
            throw new Error("The AI returned data in an unexpected format. Please try again.");
        }

        if (!validationResult.data || !validationResult.data.menuItems) {
            console.warn('AI did not return menu items in the expected format.', validationResult.data);
            return { menuItems: [] };
        }
        return validationResult.data;
    } catch (e: any) {
        console.error("Error parsing or validating AI response:", e);
        console.log("Raw AI response text:", text);
        throw new Error("Failed to process the generated menu from the AI. Please check the logs.");
    }
  }
);
