/**
 * The Walk - Region/World Definitions
 * All regions and portals in the game
 * Maps are 256x256 blocks, coordinates roughly 0-258 in X/Z
 */

import type { RegionDefinition } from '../types';

export const REGIONS: RegionDefinition[] = [
  {
    id: 'MainHub',
    name: 'Holy Land Overworld',
    type: 'hub',
    maxPlayers: 200,
    size: { width: 256, length: 256 },
    biomeHint: 'overworld_plateau',
    blockPalette: {
      ground: 'hytopia:grass',
      path: 'hytopia:path_block',
      stone: 'hytopia:stone',
      wood: 'hytopia:oak_planks'
    },
    spawnPoint: { x: 128, y: 10, z: 128 },
    portals: [
      {
        id: 'portal_nazareth',
        targetRegionId: 'Nazareth',
        position: { x: 80, y: 5, z: 128 },
        label: 'Nazareth'
      },
      {
        id: 'portal_cana',
        targetRegionId: 'Cana',
        position: { x: 176, y: 5, z: 128 },
        label: 'Cana of Galilee'
      },
      {
        id: 'portal_sea_of_galilee',
        targetRegionId: 'SeaOfGalilee',
        position: { x: 128, y: 5, z: 80 },
        label: 'Sea of Galilee'
      },
      {
        id: 'portal_bethlehem',
        targetRegionId: 'Bethlehem',
        position: { x: 128, y: 5, z: 176 },
        label: 'Bethlehem'
      }
    ]
  },
  {
    id: 'Nazareth',
    name: 'Nazareth',
    type: 'town',
    maxPlayers: 120,
    size: { width: 256, length: 256 },
    biomeHint: 'rural_hills',
    blockPalette: {
      ground: 'hytopia:sandstone',
      path: 'hytopia:packed_dirt',
      house_wall: 'hytopia:sandstone_bricks',
      house_roof: 'hytopia:terracotta',
      field_farmland: 'hytopia:farmland'
    },
    spawnPoint: { x: 128, y: 15, z: 128 },
    pointsOfInterest: [
      {
        id: 'nazareth_synagogue',
        name: 'Nazareth Synagogue',
        position: { x: 110, y: 10, z: 110 },
        type: 'building'
      },
      {
        id: 'mary_house',
        name: "Mary's House",
        position: { x: 95, y: 10, z: 130 },
        type: 'building'
      },
      {
        id: 'nazareth_fields',
        name: 'Nazareth Fields',
        position: { x: 180, y: 10, z: 110 },
        type: 'field'
      }
    ],
    returnPortal: {
      id: 'portal_return_nazareth',
      targetRegionId: 'MainHub',
      position: { x: 128, y: 5, z: 20 },
      label: 'Return to Overworld'
    }
  },
  {
    id: 'Cana',
    name: 'Cana of Galilee',
    type: 'village',
    maxPlayers: 120,
    size: { width: 256, length: 256 },
    biomeHint: 'vineyard_hills',
    blockPalette: {
      ground: 'hytopia:sand',
      path: 'hytopia:cobblestone',
      house_wall: 'hytopia:stone_bricks',
      house_roof: 'hytopia:terracotta_red',
      vineyard: 'hytopia:leaves_vine'
    },
    spawnPoint: { x: 128, y: 15, z: 128 },
    pointsOfInterest: [
      {
        id: 'cana_feast_hall',
        name: 'Wedding Feast Hall',
        position: { x: 120, y: 10, z: 120 },
        type: 'building'
      },
      {
        id: 'cana_well',
        name: 'Village Well',
        position: { x: 140, y: 10, z: 100 },
        type: 'well'
      },
      {
        id: 'cana_vineyard',
        name: 'Vineyard',
        position: { x: 180, y: 10, z: 140 },
        type: 'field'
      }
    ],
    returnPortal: {
      id: 'portal_return_cana',
      targetRegionId: 'MainHub',
      position: { x: 128, y: 5, z: 20 },
      label: 'Return to Overworld'
    }
  },
  {
    id: 'SeaOfGalilee',
    name: 'Sea of Galilee Shore',
    type: 'coastal',
    maxPlayers: 120,
    size: { width: 256, length: 256 },
    biomeHint: 'coastal_lake',
    blockPalette: {
      ground: 'hytopia:sand',
      water: 'hytopia:water',
      dock: 'hytopia:oak_planks',
      boat: 'hytopia:oak_log'
    },
    spawnPoint: { x: 128, y: 10, z: 200 },
    pointsOfInterest: [
      {
        id: 'preaching_shore',
        name: 'Preaching Shore',
        position: { x: 128, y: 5, z: 180 },
        type: 'gathering'
      },
      {
        id: 'fishing_docks',
        name: 'Fishing Docks',
        position: { x: 160, y: 5, z: 210 },
        type: 'dock'
      }
    ],
    returnPortal: {
      id: 'portal_return_sea',
      targetRegionId: 'MainHub',
      position: { x: 128, y: 5, z: 240 },
      label: 'Return to Overworld'
    }
  },
  {
    id: 'Bethlehem',
    name: 'Bethlehem',
    type: 'town',
    maxPlayers: 120,
    size: { width: 256, length: 256 },
    biomeHint: 'mixed_hills',
    blockPalette: {
      ground: 'hytopia:sandstone',
      path: 'hytopia:packed_dirt',
      house_wall: 'hytopia:stone_bricks',
      house_roof: 'hytopia:terracotta'
    },
    spawnPoint: { x: 128, y: 20, z: 128 },
    pointsOfInterest: [
      {
        id: 'manger',
        name: 'The Manger',
        position: { x: 125, y: 15, z: 125 },
        type: 'holy_site'
      },
      {
        id: 'inn',
        name: 'The Inn',
        position: { x: 115, y: 15, z: 110 },
        type: 'building'
      },
      {
        id: 'shepherd_fields',
        name: "Shepherds' Fields",
        position: { x: 180, y: 15, z: 100 },
        type: 'pasture'
      }
    ],
    returnPortal: {
      id: 'portal_return_bethlehem',
      targetRegionId: 'MainHub',
      position: { x: 128, y: 5, z: 20 },
      label: 'Return to Overworld'
    }
  }
];

// Create a map for fast lookup
export const REGIONS_MAP: Map<string, RegionDefinition> = new Map(
  REGIONS.map(region => [region.id, region])
);

// Map file paths for each region
export const REGION_MAP_FILES: Record<string, string> = {
  'MainHub': 'maps/mainhub.json',
  'Nazareth': 'maps/nazareth.json',
  'Cana': 'maps/cana.json',
  'SeaOfGalilee': 'maps/seaofgalilee.json',
  'Bethlehem': 'maps/bethlehem.json'
};

// Portal style configuration
export const PORTAL_STYLE = {
  frameBlock: 'hytopia:stone_bricks',
  portalBlock: 'hytopia:portal_blue',
  signBlock: 'hytopia:oak_sign',
  spawnOffset: { x: 0, y: 1, z: -2 },
  portalDimensions: { width: 3, height: 4 },
  crowdBufferRadius: 6
};
