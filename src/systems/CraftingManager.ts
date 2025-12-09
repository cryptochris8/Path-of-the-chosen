/**
 * The Walk - Crafting Manager
 * Manages crafting recipes and crafting actions
 */

import type { Player } from 'hytopia';
import type { RecipeDefinition, ICraftingManager } from '../types';
import { RECIPES_MAP } from '../data/recipes';
import { getInventoryManager } from './InventoryManager';
import { getItemManager } from './ItemManager';

export class CraftingManager implements ICraftingManager {
  private recipes: Map<string, RecipeDefinition>;

  constructor() {
    this.recipes = new Map(RECIPES_MAP);
  }

  /**
   * Get a recipe by ID
   */
  getRecipe(recipeId: string): RecipeDefinition | undefined {
    return this.recipes.get(recipeId);
  }

  /**
   * Get all recipes
   */
  getAllRecipes(): RecipeDefinition[] {
    return Array.from(this.recipes.values());
  }

  /**
   * Get recipes that the player can potentially craft (has at least some ingredients)
   */
  getAvailableRecipes(player: Player): RecipeDefinition[] {
    const inventoryManager = getInventoryManager();
    const available: RecipeDefinition[] = [];

    for (const recipe of this.recipes.values()) {
      // Check if player has at least one ingredient
      const hasAnyIngredient = recipe.ingredients.some(ingredient =>
        inventoryManager.hasItem(player, ingredient.itemId, 1)
      );

      if (hasAnyIngredient) {
        available.push(recipe);
      }
    }

    return available;
  }

  /**
   * Get recipes the player can craft right now (has all ingredients)
   */
  getCraftableRecipes(player: Player): RecipeDefinition[] {
    return this.getAllRecipes().filter(recipe => this.canCraft(player, recipe.id));
  }

  /**
   * Check if player has all ingredients for a recipe
   */
  canCraft(player: Player, recipeId: string): boolean {
    const recipe = this.getRecipe(recipeId);
    if (!recipe) return false;

    const inventoryManager = getInventoryManager();

    // Check all ingredients
    for (const ingredient of recipe.ingredients) {
      if (!inventoryManager.hasItem(player, ingredient.itemId, ingredient.amount)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get missing ingredients for a recipe
   */
  getMissingIngredients(player: Player, recipeId: string): { itemId: string; need: number; have: number }[] {
    const recipe = this.getRecipe(recipeId);
    if (!recipe) return [];

    const inventoryManager = getInventoryManager();
    const missing: { itemId: string; need: number; have: number }[] = [];

    for (const ingredient of recipe.ingredients) {
      const have = inventoryManager.getItemCount(player, ingredient.itemId);
      if (have < ingredient.amount) {
        missing.push({
          itemId: ingredient.itemId,
          need: ingredient.amount,
          have
        });
      }
    }

    return missing;
  }

  /**
   * Craft an item
   * Returns true if successful
   */
  craft(player: Player, recipeId: string): boolean {
    if (!this.canCraft(player, recipeId)) {
      console.log(`[CraftingManager] ${player.username} cannot craft ${recipeId} - missing ingredients`);
      return false;
    }

    const recipe = this.getRecipe(recipeId)!;
    const inventoryManager = getInventoryManager();
    const itemManager = getItemManager();

    // Remove ingredients
    for (const ingredient of recipe.ingredients) {
      inventoryManager.removeItem(player, ingredient.itemId, ingredient.amount);
    }

    // Add output
    const success = inventoryManager.addItem(
      player,
      recipe.output.itemId,
      recipe.output.amount
    );

    if (success) {
      const outputItem = itemManager.getItem(recipe.output.itemId);
      console.log(`[CraftingManager] ${player.username} crafted ${recipe.output.amount}x ${outputItem?.name || recipe.output.itemId}`);

      // Send UI notification
      player.ui.sendData({
        type: 'CRAFT_RESULT',
        data: {
          success: true,
          recipe: recipe.name,
          outputItem: recipe.output.itemId,
          outputAmount: recipe.output.amount
        }
      });
    } else {
      // Refund ingredients if inventory is full
      for (const ingredient of recipe.ingredients) {
        inventoryManager.addItem(player, ingredient.itemId, ingredient.amount);
      }

      player.ui.sendData({
        type: 'CRAFT_RESULT',
        data: {
          success: false,
          message: 'Inventory is full!'
        }
      });
    }

    return success;
  }

  /**
   * Start crafting with a delay (for timed crafting)
   * Returns a promise that resolves when crafting is complete
   */
  async craftWithDelay(player: Player, recipeId: string): Promise<boolean> {
    const recipe = this.getRecipe(recipeId);
    if (!recipe) return false;

    if (!this.canCraft(player, recipeId)) {
      return false;
    }

    // Notify UI that crafting started
    player.ui.sendData({
      type: 'CRAFT_STARTED',
      data: {
        recipe: recipe.name,
        duration: recipe.craftTimeSeconds
      }
    });

    // Wait for craft time
    await new Promise(resolve => setTimeout(resolve, recipe.craftTimeSeconds * 1000));

    // Check again in case player lost ingredients during crafting
    return this.craft(player, recipeId);
  }

  /**
   * Get recipes by output item
   */
  getRecipesByOutput(itemId: string): RecipeDefinition[] {
    return Array.from(this.recipes.values()).filter(
      recipe => recipe.output.itemId === itemId
    );
  }

  /**
   * Get recipes that use a specific ingredient
   */
  getRecipesUsingIngredient(itemId: string): RecipeDefinition[] {
    return Array.from(this.recipes.values()).filter(
      recipe => recipe.ingredients.some(ing => ing.itemId === itemId)
    );
  }

  /**
   * Get recipe info formatted for UI
   */
  getRecipeForUI(recipeId: string, player: Player): object | null {
    const recipe = this.getRecipe(recipeId);
    if (!recipe) return null;

    const itemManager = getItemManager();
    const inventoryManager = getInventoryManager();

    const ingredientInfo = recipe.ingredients.map(ing => {
      const item = itemManager.getItem(ing.itemId);
      const have = inventoryManager.getItemCount(player, ing.itemId);
      return {
        itemId: ing.itemId,
        name: item?.name || ing.itemId,
        required: ing.amount,
        have,
        sufficient: have >= ing.amount
      };
    });

    const outputItem = itemManager.getItem(recipe.output.itemId);

    return {
      id: recipe.id,
      name: recipe.name,
      ingredients: ingredientInfo,
      output: {
        itemId: recipe.output.itemId,
        name: outputItem?.name || recipe.output.itemId,
        amount: recipe.output.amount
      },
      craftTime: recipe.craftTimeSeconds,
      canCraft: this.canCraft(player, recipeId)
    };
  }
}

// Singleton instance
let craftingManagerInstance: CraftingManager | null = null;

export function getCraftingManager(): CraftingManager {
  if (!craftingManagerInstance) {
    craftingManagerInstance = new CraftingManager();
  }
  return craftingManagerInstance;
}
