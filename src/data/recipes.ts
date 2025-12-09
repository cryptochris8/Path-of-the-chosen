/**
 * The Walk - Crafting Recipes
 * All crafting recipes available in the game
 */

import type { RecipeDefinition } from '../types';

export const RECIPES: RecipeDefinition[] = [
  {
    id: 'wheat_to_flour',
    name: 'Grind Wheat into Flour',
    ingredients: [
      { itemId: 'wheat', amount: 2 }
    ],
    toolsRequired: ['grindstone'],
    output: {
      itemId: 'flour',
      amount: 1
    },
    craftTimeSeconds: 5
  },
  {
    id: 'bake_bread',
    name: 'Bake Bread',
    ingredients: [
      { itemId: 'flour', amount: 1 },
      { itemId: 'water_jar', amount: 1 }
    ],
    toolsRequired: ['oven', 'campfire'],
    output: {
      itemId: 'bread',
      amount: 1
    },
    craftTimeSeconds: 10
  },
  {
    id: 'grill_fish',
    name: 'Grill Fish',
    ingredients: [
      { itemId: 'fish_raw', amount: 1 }
    ],
    toolsRequired: ['campfire'],
    output: {
      itemId: 'fish_grilled',
      amount: 1
    },
    craftTimeSeconds: 8
  },
  {
    id: 'craft_fishing_rod',
    name: 'Craft Fishing Rod',
    ingredients: [
      { itemId: 'wood_plank', amount: 1 },
      { itemId: 'stick', amount: 2 }
    ],
    toolsRequired: ['workbench'],
    output: {
      itemId: 'fishing_rod',
      amount: 1
    },
    craftTimeSeconds: 15
  }
];

// Create a map for fast lookup
export const RECIPES_MAP: Map<string, RecipeDefinition> = new Map(
  RECIPES.map(recipe => [recipe.id, recipe])
);
