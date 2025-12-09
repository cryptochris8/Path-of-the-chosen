/**
 * The Walk - Item Definitions
 * All items available in the game world
 */

import type { ItemDefinition } from '../types';

export const ITEMS: ItemDefinition[] = [
  {
    id: 'wheat',
    name: 'Wheat',
    category: 'material',
    edible: false,
    value: 1,
    hungerRestore: 0,
    description: 'A bundle of wheat grains for grinding into flour.'
  },
  {
    id: 'flour',
    name: 'Flour',
    category: 'material',
    edible: false,
    value: 2,
    hungerRestore: 0,
    description: 'Fine flour, prepared for baking bread.'
  },
  {
    id: 'bread',
    name: 'Bread',
    category: 'food',
    edible: true,
    value: 5,
    hungerRestore: 20,
    description: 'A loaf of bread to satisfy hunger.'
  },
  {
    id: 'fish_raw',
    name: 'Raw Fish',
    category: 'food_raw',
    edible: true,
    value: 3,
    hungerRestore: 10,
    description: 'A fresh fish. Better when cooked.'
  },
  {
    id: 'fish_grilled',
    name: 'Grilled Fish',
    category: 'food',
    edible: true,
    value: 6,
    hungerRestore: 25,
    description: 'Fish grilled over coals.'
  },
  {
    id: 'water_jar',
    name: 'Water Jar',
    category: 'container',
    edible: false,
    value: 2,
    hungerRestore: 0,
    description: 'A clay jar filled with water.'
  },
  {
    id: 'wine_jar',
    name: 'Wine Jar',
    category: 'food',
    edible: true,
    value: 20,
    hungerRestore: 5,
    description: 'A jar of wine from the wedding in Cana.'
  },
  {
    id: 'wood_plank',
    name: 'Wood Plank',
    category: 'material',
    edible: false,
    value: 1,
    hungerRestore: 0,
    description: 'A plank of wood for building and crafting.'
  },
  {
    id: 'stick',
    name: 'Stick',
    category: 'material',
    edible: false,
    value: 1,
    hungerRestore: 0,
    description: 'A simple stick, useful for tools.'
  },
  {
    id: 'fishing_rod',
    name: 'Fishing Rod',
    category: 'tool',
    edible: false,
    value: 12,
    hungerRestore: 0,
    description: 'A handmade fishing rod to catch fish.'
  },
  {
    id: 'olive',
    name: 'Olive',
    category: 'food',
    edible: true,
    value: 2,
    hungerRestore: 5,
    description: 'A small fruit from the olive tree.'
  },
  {
    id: 'coin_denarius',
    name: 'Denarius',
    category: 'currency',
    edible: false,
    value: 1,
    hungerRestore: 0,
    description: 'A silver coin used for trade.'
  }
];

// Create a map for fast lookup
export const ITEMS_MAP: Map<string, ItemDefinition> = new Map(
  ITEMS.map(item => [item.id, item])
);
