/**
 * The Walk - Inventory Manager
 * Manages player inventories
 */

import type { Player } from 'hytopia';
import type { PlayerInventory, InventoryItem, IInventoryManager } from '../types';
import { getItemManager } from './ItemManager';

const DEFAULT_MAIN_SLOTS = 32;  // 8x4 grid
const DEFAULT_HOTBAR_SLOTS = 8;

export class InventoryManager implements IInventoryManager {
  private inventories: Map<string, PlayerInventory> = new Map();

  /**
   * Initialize or get a player's inventory
   */
  getInventory(player: Player): PlayerInventory {
    const playerId = player.id;

    if (!this.inventories.has(playerId)) {
      this.inventories.set(playerId, this.createEmptyInventory());
    }

    return this.inventories.get(playerId)!;
  }

  /**
   * Set a player's inventory (used when loading saved data)
   */
  setInventory(player: Player, inventory: PlayerInventory): void {
    this.inventories.set(player.id, inventory);
  }

  /**
   * Create an empty inventory
   */
  createEmptyInventory(): PlayerInventory {
    return {
      main: [],
      hotbar: [],
      maxMainSlots: DEFAULT_MAIN_SLOTS,
      maxHotbarSlots: DEFAULT_HOTBAR_SLOTS
    };
  }

  /**
   * Add an item to a player's inventory
   * Returns true if successful, false if inventory is full
   */
  addItem(player: Player, itemId: string, amount: number): boolean {
    const itemManager = getItemManager();
    if (!itemManager.hasItem(itemId)) {
      console.warn(`[InventoryManager] Unknown item: ${itemId}`);
      return false;
    }

    const inventory = this.getInventory(player);

    // First, try to stack with existing items in hotbar
    for (const slot of inventory.hotbar) {
      if (slot.itemId === itemId) {
        slot.amount += amount;
        return true;
      }
    }

    // Then try to stack with existing items in main inventory
    for (const slot of inventory.main) {
      if (slot.itemId === itemId) {
        slot.amount += amount;
        return true;
      }
    }

    // If not stackable, try to add to hotbar first
    if (inventory.hotbar.length < inventory.maxHotbarSlots) {
      inventory.hotbar.push({ itemId, amount });
      return true;
    }

    // Then try main inventory
    if (inventory.main.length < inventory.maxMainSlots) {
      inventory.main.push({ itemId, amount });
      return true;
    }

    // Inventory full
    return false;
  }

  /**
   * Remove an item from a player's inventory
   * Returns true if successful, false if not enough items
   */
  removeItem(player: Player, itemId: string, amount: number): boolean {
    if (!this.hasItem(player, itemId, amount)) {
      return false;
    }

    const inventory = this.getInventory(player);
    let remaining = amount;

    // Remove from hotbar first
    for (let i = inventory.hotbar.length - 1; i >= 0 && remaining > 0; i--) {
      const slot = inventory.hotbar[i];
      if (slot.itemId === itemId) {
        if (slot.amount <= remaining) {
          remaining -= slot.amount;
          inventory.hotbar.splice(i, 1);
        } else {
          slot.amount -= remaining;
          remaining = 0;
        }
      }
    }

    // Then remove from main inventory
    for (let i = inventory.main.length - 1; i >= 0 && remaining > 0; i--) {
      const slot = inventory.main[i];
      if (slot.itemId === itemId) {
        if (slot.amount <= remaining) {
          remaining -= slot.amount;
          inventory.main.splice(i, 1);
        } else {
          slot.amount -= remaining;
          remaining = 0;
        }
      }
    }

    return remaining === 0;
  }

  /**
   * Check if player has at least a certain amount of an item
   */
  hasItem(player: Player, itemId: string, amount: number): boolean {
    return this.getItemCount(player, itemId) >= amount;
  }

  /**
   * Get the total count of an item in a player's inventory
   */
  getItemCount(player: Player, itemId: string): number {
    const inventory = this.getInventory(player);
    let count = 0;

    for (const slot of inventory.hotbar) {
      if (slot.itemId === itemId) {
        count += slot.amount;
      }
    }

    for (const slot of inventory.main) {
      if (slot.itemId === itemId) {
        count += slot.amount;
      }
    }

    return count;
  }

  /**
   * Get all items in inventory as a flat list
   */
  getAllItems(player: Player): InventoryItem[] {
    const inventory = this.getInventory(player);
    return [...inventory.hotbar, ...inventory.main];
  }

  /**
   * Clear player's inventory from cache (on disconnect)
   */
  clearPlayerInventory(player: Player): void {
    this.inventories.delete(player.id);
  }

  /**
   * Move item from main to hotbar
   */
  moveToHotbar(player: Player, mainIndex: number, hotbarIndex: number): boolean {
    const inventory = this.getInventory(player);

    if (mainIndex < 0 || mainIndex >= inventory.main.length) return false;
    if (hotbarIndex < 0 || hotbarIndex >= inventory.maxHotbarSlots) return false;

    const item = inventory.main[mainIndex];

    // If hotbar slot is occupied, swap
    if (hotbarIndex < inventory.hotbar.length) {
      const hotbarItem = inventory.hotbar[hotbarIndex];
      inventory.hotbar[hotbarIndex] = item;
      inventory.main[mainIndex] = hotbarItem;
    } else {
      // Move to empty hotbar slot
      inventory.hotbar[hotbarIndex] = item;
      inventory.main.splice(mainIndex, 1);
    }

    return true;
  }

  /**
   * Use/consume an item (typically food)
   * Returns the hunger restore value if successful, 0 otherwise
   */
  useItem(player: Player, itemId: string): number {
    const itemManager = getItemManager();
    const item = itemManager.getItem(itemId);

    if (!item || !item.edible) {
      return 0;
    }

    if (this.removeItem(player, itemId, 1)) {
      return item.hungerRestore;
    }

    return 0;
  }
}

// Singleton instance
let inventoryManagerInstance: InventoryManager | null = null;

export function getInventoryManager(): InventoryManager {
  if (!inventoryManagerInstance) {
    inventoryManagerInstance = new InventoryManager();
  }
  return inventoryManagerInstance;
}
