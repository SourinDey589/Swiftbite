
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
  name: z.string().describe("The name of the dish."),
  description: z.string().describe("A brief, appealing description of the dish."),
  price: z.number().describe("A realistic price for the dish in USD. E.g., 14.99."),
  category: z.enum(foodCategories as [string, ...string[]]).describe("A suitable category for the dish from the provided list."),
  imageUrl: z.string().url().describe("A placeholder image URL from placehold.co (e.g., https://placehold.co/400x300.png). Do not add text to the URL."),
  'data-ai-hint': z.string().describe("One or two keywords for a real image search, e.g., 'margherita pizza'."),
  isVegetarian: z.boolean().describe("Whether the dish is vegetarian."),
  rating: z.number().min(3.5).max(5).describe("A plausible high rating between 3.5 and 5."),
  portionSize: z.string().describe("A typical portion size, e.g., 'Serves 1' or '12-inch'."),
  flavorProfile: z.string().describe("A short description of the flavors, e.g., 'Spicy & Tangy' or 'Rich & Creamy'."),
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

const prompt = ai.definePrompt({
  name: 'generateMenuPrompt',
  input: {schema: GenerateMenuInputSchema},
  output: {schema: GenerateMenuOutputSchema},
  prompt: `You are a professional menu consultant for a food delivery app. Your task is to create a compelling and realistic starter menu for a new restaurant partner.

Restaurant Name: {{{restaurantName}}}
Cuisine: {{{cuisine}}}

Generate a list of 5 to 7 menu items that fit the restaurant's concept. For each item, provide all the required fields in the output schema.
- The descriptions should be appealing and concise.
- Prices should be realistic for a typical delivery restaurant.
- Ratings should be high to make the menu attractive, between 3.5 and 5.0.
- For the category, you MUST choose one of the options from the provided list.
- For image URLs, use placehold.co with appropriate dimensions (e.g., 400x300.png). Do NOT add text to the URL.
- The 'data-ai-hint' should be 1-2 keywords for finding a real image later.

Please provide the response in the required JSON format.
`,
});

const generateMenuFlow = ai.defineFlow(
  {
    name: 'generateMenuFlow',
    inputSchema: GenerateMenuInputSchema,
    outputSchema: GenerateMenuOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output || !output.menuItems) {
      console.warn('AI did not return menu items in the expected format.', output);
      return { menuItems: [] };
    }
    return output;
  }
);
