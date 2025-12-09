/**
 * The Walk - Item Manager
 * Manages item definitions and lookups
 */

import type { ItemDefinition, IItemManager } from '../types';
import { ITEMS, ITEMS_MAP } from '../data/items';

export class ItemManager implements IItemManager {
  private items: Map<string, ItemDefinition>;

  constructor() {
    this.items = new Map(ITEMS_MAP);
  }

  /**
   * Get an item definition by ID
   */
  getItem(itemId: string): ItemDefinition | undefined {
    return this.items.get(itemId);
  }

  /**
   * Get all item definitions
   */
  getAllItems(): ItemDefinition[] {
    return Array.from(this.items.values());
  }

  /**
   * Get items by category
   */
  getItemsByCategory(category: string): ItemDefinition[] {
    return this.getAllItems().filter(item => item.category === category);
  }

  /**
   * Get all edible items
   */
  getEdibleItems(): ItemDefinition[] {
    return this.getAllItems().filter(item => item.edible);
  }

  /**
   * Check if an item exists
   */
  hasItem(itemId: string): boolean {
    return this.items.has(itemId);
  }
}

// Singleton instance
let itemManagerInstance: ItemManager | null = null;

export function getItemManager(): ItemManager {
  if (!itemManagerInstance) {
    itemManagerInstance = new ItemManager();
  }
  return itemManagerInstance;
}
