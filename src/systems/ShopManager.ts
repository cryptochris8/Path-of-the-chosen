/**
 * The Walk - Shop Manager
 * Manages NPC shops, purchases, and daily limits
 * Uses coin_denarius from player inventory as currency
 */

import type { Player } from 'hytopia';
import type { ShopDefinition, ShopItem } from '../types';
import { SHOPS_MAP, getShopByNpcId } from '../data/shops';
import { ITEMS_MAP } from '../data/items';
import { getInventoryManager } from './InventoryManager';

// Currency item ID
const CURRENCY_ITEM = 'coin_denarius';

// Track daily purchases per player per shop item
interface PlayerPurchaseRecord {
  date: string;  // YYYY-MM-DD format
  purchases: Record<string, Record<string, number>>;  // shopId -> itemId -> count
}

export class ShopManager {
  private purchaseRecords: Map<string, PlayerPurchaseRecord> = new Map();

  /**
   * Get a shop by ID
   */
  getShop(shopId: string): ShopDefinition | undefined {
    return SHOPS_MAP.get(shopId);
  }

  /**
   * Get shop for an NPC
   */
  getShopForNPC(npcId: string): ShopDefinition | undefined {
    return getShopByNpcId(npcId);
  }

  /**
   * Check if an NPC has a shop
   */
  hasShop(npcId: string): boolean {
    return getShopByNpcId(npcId) !== undefined;
  }

  /**
   * Get the current date string (for daily limit tracking)
   */
  private getTodayString(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  /**
   * Get or create purchase record for a player
   */
  private getPlayerRecord(playerId: string): PlayerPurchaseRecord {
    const today = this.getTodayString();
    let record = this.purchaseRecords.get(playerId);

    // Reset if date changed (new day)
    if (!record || record.date !== today) {
      record = { date: today, purchases: {} };
      this.purchaseRecords.set(playerId, record);
    }

    return record;
  }

  /**
   * Get remaining purchase count for an item today
   */
  getRemainingPurchases(playerId: string, shopId: string, itemId: string): number {
    const shop = this.getShop(shopId);
    if (!shop) return 0;

    const shopItem = shop.inventory.find(i => i.itemId === itemId);
    if (!shopItem) return 0;

    const record = this.getPlayerRecord(playerId);
    const shopPurchases = record.purchases[shopId] || {};
    const purchasedToday = shopPurchases[itemId] || 0;

    return Math.max(0, shopItem.maxPerDay - purchasedToday);
  }

  /**
   * Get player's coin_denarius count from inventory
   */
  getPlayerCoins(player: Player): number {
    const inventoryManager = getInventoryManager();
    return inventoryManager.getItemCount(player, CURRENCY_ITEM);
  }

  /**
   * Check if player can purchase an item
   */
  canPurchase(player: Player, shopId: string, itemId: string, amount: number = 1): { canBuy: boolean; reason?: string } {
    const shop = this.getShop(shopId);
    if (!shop) {
      return { canBuy: false, reason: 'Shop not found' };
    }

    const shopItem = shop.inventory.find(i => i.itemId === itemId);
    if (!shopItem) {
      return { canBuy: false, reason: 'Item not available in this shop' };
    }

    const item = ITEMS_MAP.get(itemId);
    if (!item) {
      return { canBuy: false, reason: 'Invalid item' };
    }

    // Check daily limit
    const remaining = this.getRemainingPurchases(player.id, shopId, itemId);
    if (remaining < amount) {
      return { canBuy: false, reason: `Daily limit reached. Can only buy ${remaining} more today.` };
    }

    // Check player has enough coin_denarius in inventory
    const playerCoins = this.getPlayerCoins(player);
    const totalCost = shopItem.priceCoins * amount;

    if (playerCoins < totalCost) {
      return { canBuy: false, reason: `Not enough denarii. Need ${totalCost}, have ${playerCoins}.` };
    }

    return { canBuy: true };
  }

  /**
   * Purchase an item from a shop
   */
  purchase(player: Player, shopId: string, itemId: string, amount: number = 1): boolean {
    const canPurchaseResult = this.canPurchase(player, shopId, itemId, amount);
    if (!canPurchaseResult.canBuy) {
      // Notify player of failure
      player.ui.sendData({
        type: 'NOTIFICATION',
        notificationType: 'error',
        message: canPurchaseResult.reason || 'Cannot purchase item'
      });
      return false;
    }

    const shop = this.getShop(shopId)!;
    const shopItem = shop.inventory.find(i => i.itemId === itemId)!;
    const item = ITEMS_MAP.get(itemId)!;
    const totalCost = shopItem.priceCoins * amount;

    // Remove coin_denarius from inventory
    const inventoryManager = getInventoryManager();
    const removed = inventoryManager.removeItem(player, CURRENCY_ITEM, totalCost);

    if (!removed) {
      player.ui.sendData({
        type: 'NOTIFICATION',
        notificationType: 'error',
        message: 'Failed to spend coins'
      });
      return false;
    }

    // Add purchased item to inventory
    inventoryManager.addItem(player, itemId, amount);

    // Record purchase
    const record = this.getPlayerRecord(player.id);
    if (!record.purchases[shopId]) {
      record.purchases[shopId] = {};
    }
    record.purchases[shopId][itemId] = (record.purchases[shopId][itemId] || 0) + amount;

    // Notify player of success
    player.ui.sendData({
      type: 'NOTIFICATION',
      notificationType: 'success',
      message: `Purchased ${amount}x ${item.name} for ${totalCost} denarii`
    });

    console.log(`[ShopManager] ${player.username} purchased ${amount}x ${itemId} from ${shopId} for ${totalCost} denarii`);
    return true;
  }

  /**
   * Open shop UI for a player
   */
  openShop(player: Player, npcId: string): void {
    const shop = this.getShopForNPC(npcId);
    if (!shop) {
      console.warn(`[ShopManager] No shop found for NPC: ${npcId}`);
      return;
    }

    // Unlock pointer so player can click shop buttons
    player.ui.lockPointer(false);

    // Get player's coin_denarius count from inventory
    const playerCoins = this.getPlayerCoins(player);

    // Build shop data with remaining purchases
    const shopData = {
      shopId: shop.id,
      displayName: shop.displayName,
      playerCoins: playerCoins,
      items: shop.inventory.map(shopItem => {
        const item = ITEMS_MAP.get(shopItem.itemId);
        const remaining = this.getRemainingPurchases(player.id, shop.id, shopItem.itemId);
        return {
          itemId: shopItem.itemId,
          name: item?.name || shopItem.itemId,
          description: item?.description || '',
          price: shopItem.priceCoins,
          remainingToday: remaining,
          maxPerDay: shopItem.maxPerDay
        };
      })
    };

    // Send shop data to UI
    player.ui.sendData({
      type: 'SHOP_OPEN',
      shop: shopData
    });

    console.log(`[ShopManager] Opened shop ${shop.displayName} for ${player.username}`);
  }

  /**
   * Close shop UI for a player
   */
  closeShop(player: Player): void {
    player.ui.sendData({
      type: 'SHOP_CLOSE'
    });
  }
}

// Singleton instance
let shopManagerInstance: ShopManager | null = null;

export function getShopManager(): ShopManager {
  if (!shopManagerInstance) {
    shopManagerInstance = new ShopManager();
  }
  return shopManagerInstance;
}
