/**
 * The Walk - Shop Definitions
 * NPC merchant shops and their inventories
 */

import type { ShopDefinition } from '../types';

export const SHOPS: ShopDefinition[] = [
  {
    id: 'cana_food_merchant_shop',
    npcId: 'cana_food_merchant',
    regionId: 'Cana',
    displayName: 'Cana Market Stall',
    inventory: [
      {
        itemId: 'bread',
        priceCoins: 3,
        maxPerDay: 10
      },
      {
        itemId: 'olive',
        priceCoins: 1,
        maxPerDay: 20
      },
      {
        itemId: 'water_jar',
        priceCoins: 2,
        maxPerDay: 8
      }
    ]
  },
  {
    id: 'galilee_fishing_vendor_shop',
    npcId: 'galilee_fishing_vendor',
    regionId: 'SeaOfGalilee',
    displayName: 'Fishing Supplies',
    inventory: [
      {
        itemId: 'fishing_rod',
        priceCoins: 12,
        maxPerDay: 5
      },
      {
        itemId: 'stick',
        priceCoins: 1,
        maxPerDay: 30
      }
    ]
  },
  {
    id: 'bethlehem_inn_food',
    npcId: 'bethlehem_innkeeper',
    regionId: 'Bethlehem',
    displayName: 'Inn Table',
    inventory: [
      {
        itemId: 'bread',
        priceCoins: 4,
        maxPerDay: 12
      },
      {
        itemId: 'water_jar',
        priceCoins: 2,
        maxPerDay: 10
      }
    ]
  }
];

// Create a map for fast lookup
export const SHOPS_MAP: Map<string, ShopDefinition> = new Map(
  SHOPS.map(shop => [shop.id, shop])
);

// Get shop by NPC ID
export function getShopByNpcId(npcId: string): ShopDefinition | undefined {
  return SHOPS.find(shop => shop.npcId === npcId);
}
