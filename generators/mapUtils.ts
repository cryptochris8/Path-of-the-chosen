/**
 * Map Generation Utilities for The Walk MMORPG
 * Biblical map generator for Hytopia
 */

import * as fs from 'fs';
import * as path from 'path';

// ============================================================================
// TYPES
// ============================================================================

export interface MapConfig {
  size: [number, number];
  terrain: { type: TerrainType };
  districts: Record<string, District>;
  structures?: Record<string, Structure>;
  portals: Portal[];
}

export type TerrainType = 'plains' | 'hills_soft' | 'mixed_hills' | 'vineyard_hills' | 'coastline';

export interface District {
  type: DistrictType;
  bounds: [[number, number], [number, number]];
}

export type DistrictType =
  | 'plaza' | 'village_core' | 'village' | 'farmland' | 'orchard'
  | 'holy_site' | 'pasture' | 'event_hall' | 'vine_terraces'
  | 'shoreline' | 'dock';

export interface Structure {
  position: [number, number];
}

export interface Portal {
  id: string;
  position: [number, number];
  target: string;
}

export interface BlockType {
  id: number;
  name: string;
  textureUri: string;
  isCustom: boolean;
  isMultiTexture: boolean;
  isLiquid?: boolean;
}

export interface MapData {
  blockTypes: BlockType[];
  blocks: Record<string, number>;
}

// ============================================================================
// BLOCK DEFINITIONS
// ============================================================================

export const BLOCKS = {
  // Terrain
  GRASS: { id: 1, name: 'grass-block', textureUri: 'blocks/grass-block', isMultiTexture: true },
  DIRT: { id: 2, name: 'dirt', textureUri: 'blocks/dirt.png', isMultiTexture: false },
  STONE: { id: 3, name: 'stone', textureUri: 'blocks/stone.png', isMultiTexture: false },
  SAND: { id: 4, name: 'sand', textureUri: 'blocks/sand.png', isMultiTexture: false },
  WATER: { id: 5, name: 'water', textureUri: 'blocks/water.png', isMultiTexture: false, isLiquid: true },

  // Building Materials
  SANDSTONE: { id: 6, name: 'sandstone', textureUri: 'blocks/sandstone', isMultiTexture: true },
  STONE_BRICKS: { id: 7, name: 'stone-bricks', textureUri: 'blocks/stone-bricks.png', isMultiTexture: false },
  BRICKS: { id: 8, name: 'bricks', textureUri: 'blocks/bricks.png', isMultiTexture: false },
  COBBLESTONE: { id: 9, name: 'cobblestone', textureUri: 'blocks/cobblestone.png', isMultiTexture: false },

  // Wood
  OAK_LOG: { id: 10, name: 'oak-log', textureUri: 'blocks/oak-log', isMultiTexture: true },
  OAK_PLANKS: { id: 11, name: 'oak-planks', textureUri: 'blocks/oak-planks.png', isMultiTexture: false },
  OAK_LEAVES: { id: 12, name: 'oak-leaves', textureUri: 'blocks/oak-leaves.png', isMultiTexture: false },
  SPRUCE_LOG: { id: 13, name: 'spruce-log', textureUri: 'blocks/spruce-log', isMultiTexture: true },
  SPRUCE_LEAVES: { id: 14, name: 'spruce-leaves', textureUri: 'blocks/spruce-leaves.png', isMultiTexture: false },

  // Colors/Decorative
  TERRACOTTA: { id: 15, name: 'brown-concrete', textureUri: 'blocks/brown-concrete.png', isMultiTexture: false },
  WHITE_CONCRETE: { id: 16, name: 'white-concrete', textureUri: 'blocks/white-concrete.png', isMultiTexture: false },
  CLAY: { id: 17, name: 'gray-concrete', textureUri: 'blocks/gray-concrete.png', isMultiTexture: false },

  // Path
  PATH: { id: 18, name: 'path-block', textureUri: 'blocks/path-block', isMultiTexture: true },
  GRAVEL: { id: 19, name: 'gravel', textureUri: 'blocks/gravel.png', isMultiTexture: false },

  // Farming
  FARMLAND: { id: 20, name: 'farmland', textureUri: 'blocks/farmland', isMultiTexture: true },
  HAY: { id: 21, name: 'hay', textureUri: 'blocks/hay', isMultiTexture: true },

  // Portal
  PORTAL_BLUE: { id: 22, name: 'blue-concrete', textureUri: 'blocks/blue-concrete.png', isMultiTexture: false },

  // Vegetation
  GRASS_TALL: { id: 23, name: 'grass-tall', textureUri: 'blocks/grass-tall.png', isMultiTexture: false },
  FLOWERS: { id: 24, name: 'grass-flower-block', textureUri: 'blocks/grass-flower-block', isMultiTexture: true },

  // Additional
  MOSSY_COBBLESTONE: { id: 25, name: 'mossy-cobblestone', textureUri: 'blocks/mossy-cobblestone.png', isMultiTexture: false },
  SMOOTH_STONE: { id: 26, name: 'smooth-stone', textureUri: 'blocks/smooth-stone.png', isMultiTexture: false },

  // Glass for windows
  GLASS: { id: 27, name: 'glass', textureUri: 'blocks/glass.png', isMultiTexture: false },
};

// ============================================================================
// NOISE FUNCTIONS
// ============================================================================

// Simple pseudo-random seeded noise
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

// 2D Perlin-like noise using interpolation
function smoothNoise(x: number, z: number, seed: number): number {
  const rand = seededRandom(seed + Math.floor(x) * 1000 + Math.floor(z));
  return rand();
}

function interpolatedNoise(x: number, z: number, seed: number): number {
  const intX = Math.floor(x);
  const intZ = Math.floor(z);
  const fracX = x - intX;
  const fracZ = z - intZ;

  const v1 = smoothNoise(intX, intZ, seed);
  const v2 = smoothNoise(intX + 1, intZ, seed);
  const v3 = smoothNoise(intX, intZ + 1, seed);
  const v4 = smoothNoise(intX + 1, intZ + 1, seed);

  const i1 = v1 * (1 - fracX) + v2 * fracX;
  const i2 = v3 * (1 - fracX) + v4 * fracX;

  return i1 * (1 - fracZ) + i2 * fracZ;
}

export function perlinNoise(x: number, z: number, seed: number, octaves: number = 4, persistence: number = 0.5): number {
  let total = 0;
  let frequency = 1;
  let amplitude = 1;
  let maxValue = 0;

  for (let i = 0; i < octaves; i++) {
    total += interpolatedNoise(x * frequency / 32, z * frequency / 32, seed + i * 1000) * amplitude;
    maxValue += amplitude;
    amplitude *= persistence;
    frequency *= 2;
  }

  return total / maxValue;
}

// ============================================================================
// MAP GENERATOR CLASS
// ============================================================================

export class MapGenerator {
  private blocks: Record<string, number> = {};
  private config: MapConfig;
  private seed: number;
  private heightMap: number[][] = [];

  constructor(config: MapConfig, seed: number = 12345) {
    this.config = config;
    this.seed = seed;
  }

  // Set a block at position
  setBlock(x: number, y: number, z: number, blockId: number): void {
    this.blocks[`${x},${y},${z}`] = blockId;
  }

  // Get block at position
  getBlock(x: number, y: number, z: number): number | undefined {
    return this.blocks[`${x},${y},${z}`];
  }

  // Check if position is within district bounds
  isInDistrict(x: number, z: number, bounds: [[number, number], [number, number]]): boolean {
    return x >= bounds[0][0] && x <= bounds[1][0] && z >= bounds[0][1] && z <= bounds[1][1];
  }

  // Generate the entire map
  generate(): MapData {
    console.log(`Generating ${this.config.size[0]}x${this.config.size[1]} map...`);

    // Initialize height map
    this.generateHeightMap();

    // Generate base terrain
    this.generateTerrain();

    // Process districts
    this.processDistricts();

    // Generate structures
    if (this.config.structures) {
      this.generateStructures();
    }

    // Generate portals
    this.generatePortals();

    // Generate roads connecting structures
    this.generateRoads();

    // Add vegetation
    this.addVegetation();

    return this.exportMap();
  }

  // Generate height map based on terrain type
  private generateHeightMap(): void {
    const [sizeX, sizeZ] = this.config.size;
    this.heightMap = [];

    for (let x = 0; x < sizeX; x++) {
      this.heightMap[x] = [];
      for (let z = 0; z < sizeZ; z++) {
        let height = 0;

        switch (this.config.terrain.type) {
          case 'plains':
            height = 1 + Math.floor(perlinNoise(x, z, this.seed) * 2);
            break;
          case 'hills_soft':
            height = 1 + Math.floor(perlinNoise(x, z, this.seed, 4, 0.4) * 6);
            break;
          case 'mixed_hills':
            height = 1 + Math.floor(perlinNoise(x, z, this.seed, 5, 0.5) * 8);
            break;
          case 'vineyard_hills':
            height = 1 + Math.floor(perlinNoise(x, z, this.seed, 3, 0.3) * 5);
            break;
          case 'coastline':
            // Water in southern half, land in northern half
            if (z > 150) {
              height = 0; // Water level
            } else {
              const distFromWater = 150 - z;
              const baseHeight = Math.min(distFromWater / 10, 5);
              height = Math.floor(baseHeight + perlinNoise(x, z, this.seed) * 3);
            }
            break;
        }

        // Flatten areas within districts
        for (const [, district] of Object.entries(this.config.districts)) {
          if (this.isInDistrict(x, z, district.bounds)) {
            if (['plaza', 'village_core', 'village', 'event_hall', 'dock'].includes(district.type)) {
              // Flatten to average height
              height = Math.max(2, Math.min(height, 4));
            }
          }
        }

        this.heightMap[x][z] = height;
      }
    }
  }

  // Generate base terrain blocks
  private generateTerrain(): void {
    const [sizeX, sizeZ] = this.config.size;

    for (let x = 0; x < sizeX; x++) {
      for (let z = 0; z < sizeZ; z++) {
        const surfaceHeight = this.heightMap[x][z];

        // Check for coastline water
        if (this.config.terrain.type === 'coastline' && z > 150) {
          // Water blocks
          for (let y = 0; y <= 2; y++) {
            this.setBlock(x, y, z, BLOCKS.WATER.id);
          }
          // Sandy bottom
          this.setBlock(x, 0, z, BLOCKS.SAND.id);
          continue;
        }

        // Normal terrain
        for (let y = 0; y <= surfaceHeight; y++) {
          if (y === surfaceHeight) {
            // Surface layer
            if (this.config.terrain.type === 'coastline' && z > 140) {
              this.setBlock(x, y, z, BLOCKS.SAND.id);
            } else {
              this.setBlock(x, y, z, BLOCKS.GRASS.id);
            }
          } else if (y >= surfaceHeight - 3) {
            this.setBlock(x, y, z, BLOCKS.DIRT.id);
          } else {
            this.setBlock(x, y, z, BLOCKS.STONE.id);
          }
        }
      }
    }

    console.log('  Terrain generated');
  }

  // Process each district
  private processDistricts(): void {
    for (const [name, district] of Object.entries(this.config.districts)) {
      console.log(`  Processing district: ${name} (${district.type})`);

      const [[x1, z1], [x2, z2]] = district.bounds;

      switch (district.type) {
        case 'plaza':
          this.generatePlaza(x1, z1, x2, z2);
          break;
        case 'village_core':
        case 'village':
          this.generateVillage(x1, z1, x2, z2);
          break;
        case 'farmland':
          this.generateFarmland(x1, z1, x2, z2);
          break;
        case 'orchard':
          this.generateOrchard(x1, z1, x2, z2);
          break;
        case 'holy_site':
          this.generateHolySite(x1, z1, x2, z2);
          break;
        case 'pasture':
          this.generatePasture(x1, z1, x2, z2);
          break;
        case 'event_hall':
          this.generateEventHallArea(x1, z1, x2, z2);
          break;
        case 'vine_terraces':
          this.generateVineyards(x1, z1, x2, z2);
          break;
        case 'shoreline':
          // Already handled in terrain generation
          break;
        case 'dock':
          this.generateDock(x1, z1, x2, z2);
          break;
      }
    }
  }

  // Generate central plaza
  private generatePlaza(x1: number, z1: number, x2: number, z2: number): void {
    const centerX = Math.floor((x1 + x2) / 2);
    const centerZ = Math.floor((z1 + z2) / 2);
    const y = 3; // Fixed plaza height

    // Flatten and pave the plaza
    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        // Clear above
        for (let cy = y + 1; cy <= y + 10; cy++) {
          delete this.blocks[`${x},${cy},${z}`];
        }

        // Pave with stone bricks
        const distFromCenter = Math.sqrt((x - centerX) ** 2 + (z - centerZ) ** 2);
        if (distFromCenter < 20) {
          this.setBlock(x, y, z, BLOCKS.SMOOTH_STONE.id);
        } else {
          this.setBlock(x, y, z, BLOCKS.STONE_BRICKS.id);
        }

        // Fill underneath
        for (let cy = 0; cy < y; cy++) {
          this.setBlock(x, cy, z, BLOCKS.STONE.id);
        }
      }
    }

    // Add decorative fountain in center
    this.buildFountain(centerX, y + 1, centerZ);

    // Add stone pillars at corners
    this.buildPillar(x1 + 5, y + 1, z1 + 5);
    this.buildPillar(x2 - 5, y + 1, z1 + 5);
    this.buildPillar(x1 + 5, y + 1, z2 - 5);
    this.buildPillar(x2 - 5, y + 1, z2 - 5);
  }

  // Build a decorative fountain
  private buildFountain(x: number, y: number, z: number): void {
    // Base ring
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 || Math.abs(dz) === 2) {
          this.setBlock(x + dx, y, z + dz, BLOCKS.STONE_BRICKS.id);
        } else {
          this.setBlock(x + dx, y, z + dz, BLOCKS.WATER.id);
        }
      }
    }
    // Center pillar
    this.setBlock(x, y + 1, z, BLOCKS.STONE_BRICKS.id);
    this.setBlock(x, y + 2, z, BLOCKS.STONE_BRICKS.id);
  }

  // Build a decorative pillar
  private buildPillar(x: number, y: number, z: number): void {
    for (let dy = 0; dy < 5; dy++) {
      this.setBlock(x, y + dy, z, BLOCKS.SANDSTONE.id);
    }
  }

  // Generate village area
  private generateVillage(x1: number, z1: number, x2: number, z2: number): void {
    const y = 3;

    // Flatten terrain
    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        this.heightMap[x][z] = y;
        this.setBlock(x, y, z, BLOCKS.GRASS.id);
        for (let cy = 0; cy < y; cy++) {
          this.setBlock(x, cy, z, BLOCKS.DIRT.id);
        }
        // Clear above
        for (let cy = y + 1; cy <= y + 15; cy++) {
          delete this.blocks[`${x},${cy},${z}`];
        }
      }
    }

    // Add some village houses
    const houseCount = Math.floor(((x2 - x1) * (z2 - z1)) / 400);
    const rand = seededRandom(this.seed + 100);

    for (let i = 0; i < houseCount; i++) {
      const hx = x1 + 10 + Math.floor(rand() * (x2 - x1 - 20));
      const hz = z1 + 10 + Math.floor(rand() * (z2 - z1 - 20));
      this.buildHouse(hx, y + 1, hz, 6 + Math.floor(rand() * 4), 6 + Math.floor(rand() * 4));
    }
  }

  // Build a simple house
  private buildHouse(x: number, y: number, z: number, width: number, depth: number): void {
    const height = 4;

    // Walls
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        this.setBlock(x + dx, y + dy, z, BLOCKS.SANDSTONE.id);
        this.setBlock(x + dx, y + dy, z + depth - 1, BLOCKS.SANDSTONE.id);
      }
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x, y + dy, z + dz, BLOCKS.SANDSTONE.id);
        this.setBlock(x + width - 1, y + dy, z + dz, BLOCKS.SANDSTONE.id);
      }
    }

    // Flat roof (terracotta)
    for (let dx = 0; dx < width; dx++) {
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x + dx, y + height, z + dz, BLOCKS.TERRACOTTA.id);
      }
    }

    // Door opening
    this.setBlock(x + Math.floor(width / 2), y, z, BLOCKS.OAK_PLANKS.id);
    delete this.blocks[`${x + Math.floor(width / 2)},${y + 1},${z}`];
    delete this.blocks[`${x + Math.floor(width / 2)},${y + 2},${z}`];

    // Window
    if (width > 4) {
      this.setBlock(x + 2, y + 2, z, BLOCKS.GLASS.id);
      this.setBlock(x + width - 3, y + 2, z, BLOCKS.GLASS.id);
    }

    // Floor
    for (let dx = 1; dx < width - 1; dx++) {
      for (let dz = 1; dz < depth - 1; dz++) {
        this.setBlock(x + dx, y, z + dz, BLOCKS.OAK_PLANKS.id);
      }
    }
  }

  // Generate farmland
  private generateFarmland(x1: number, z1: number, x2: number, z2: number): void {
    const y = 3;

    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        this.heightMap[x][z] = y;

        // Create farm rows
        if ((z - z1) % 4 < 2) {
          this.setBlock(x, y, z, BLOCKS.FARMLAND.id);
          // Add wheat (hay block as placeholder)
          if ((x + z) % 3 !== 0) {
            this.setBlock(x, y + 1, z, BLOCKS.HAY.id);
          }
        } else {
          this.setBlock(x, y, z, BLOCKS.PATH.id);
        }

        for (let cy = 0; cy < y; cy++) {
          this.setBlock(x, cy, z, BLOCKS.DIRT.id);
        }
      }
    }
  }

  // Generate orchard (olive grove)
  private generateOrchard(x1: number, z1: number, x2: number, z2: number): void {
    const y = 3;

    // Flatten
    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        this.heightMap[x][z] = y;
        this.setBlock(x, y, z, BLOCKS.GRASS.id);
        for (let cy = 0; cy < y; cy++) {
          this.setBlock(x, cy, z, BLOCKS.DIRT.id);
        }
      }
    }

    // Plant olive trees in grid
    for (let x = x1 + 5; x < x2 - 5; x += 8) {
      for (let z = z1 + 5; z < z2 - 5; z += 8) {
        this.buildTree(x, y + 1, z, 'olive');
      }
    }
  }

  // Build a tree
  private buildTree(x: number, y: number, z: number, type: 'oak' | 'olive' | 'spruce' = 'oak'): void {
    const logBlock = type === 'spruce' ? BLOCKS.SPRUCE_LOG.id : BLOCKS.OAK_LOG.id;
    const leafBlock = type === 'spruce' ? BLOCKS.SPRUCE_LEAVES.id : BLOCKS.OAK_LEAVES.id;
    const trunkHeight = type === 'olive' ? 3 : (type === 'spruce' ? 6 : 4);

    // Trunk
    for (let dy = 0; dy < trunkHeight; dy++) {
      this.setBlock(x, y + dy, z, logBlock);
    }

    // Canopy
    const canopyStart = trunkHeight - 1;
    const canopySize = type === 'spruce' ? 2 : 3;

    for (let dy = canopyStart; dy < trunkHeight + 2; dy++) {
      const radius = dy === trunkHeight + 1 ? 1 : canopySize;
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
          if (dx === 0 && dz === 0 && dy < trunkHeight) continue;
          if (Math.abs(dx) + Math.abs(dz) <= radius + 1) {
            this.setBlock(x + dx, y + dy, z + dz, leafBlock);
          }
        }
      }
    }
  }

  // Generate holy site
  private generateHolySite(x1: number, z1: number, x2: number, z2: number): void {
    const centerX = Math.floor((x1 + x2) / 2);
    const centerZ = Math.floor((z1 + z2) / 2);
    const y = 3;

    // Flatten and pave
    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        this.heightMap[x][z] = y;
        this.setBlock(x, y, z, BLOCKS.SMOOTH_STONE.id);
        for (let cy = 0; cy < y; cy++) {
          this.setBlock(x, cy, z, BLOCKS.STONE.id);
        }
      }
    }

    // Add low wall around
    for (let x = x1; x <= x2; x++) {
      this.setBlock(x, y + 1, z1, BLOCKS.STONE_BRICKS.id);
      this.setBlock(x, y + 1, z2, BLOCKS.STONE_BRICKS.id);
    }
    for (let z = z1; z <= z2; z++) {
      this.setBlock(x1, y + 1, z, BLOCKS.STONE_BRICKS.id);
      this.setBlock(x2, y + 1, z, BLOCKS.STONE_BRICKS.id);
    }
  }

  // Generate pasture (shepherd fields)
  private generatePasture(x1: number, z1: number, x2: number, z2: number): void {
    const rand = seededRandom(this.seed + 200);

    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        const y = this.heightMap[x][z];

        // Add some grass tufts
        if (rand() < 0.1) {
          this.setBlock(x, y + 1, z, BLOCKS.GRASS_TALL.id);
        }

        // Add occasional flowers
        if (rand() < 0.03) {
          this.setBlock(x, y, z, BLOCKS.FLOWERS.id);
        }
      }
    }

    // Add a few trees
    for (let i = 0; i < 5; i++) {
      const tx = x1 + 10 + Math.floor(rand() * (x2 - x1 - 20));
      const tz = z1 + 10 + Math.floor(rand() * (z2 - z1 - 20));
      const ty = this.heightMap[tx][tz];
      this.buildTree(tx, ty + 1, tz, 'oak');
    }
  }

  // Generate event hall area
  private generateEventHallArea(x1: number, z1: number, x2: number, z2: number): void {
    const y = 3;

    // Flatten
    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        this.heightMap[x][z] = y;
        this.setBlock(x, y, z, BLOCKS.STONE_BRICKS.id);
        for (let cy = 0; cy < y; cy++) {
          this.setBlock(x, cy, z, BLOCKS.STONE.id);
        }
      }
    }
  }

  // Generate vineyards
  private generateVineyards(x1: number, z1: number, x2: number, z2: number): void {
    const y = 3;

    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        this.heightMap[x][z] = y;

        // Vine rows
        if ((x - x1) % 4 === 0) {
          // Trellis posts
          if ((z - z1) % 6 === 0) {
            this.setBlock(x, y + 1, z, BLOCKS.OAK_LOG.id);
            this.setBlock(x, y + 2, z, BLOCKS.OAK_LOG.id);
          }
          // Horizontal beams
          this.setBlock(x, y + 2, z, BLOCKS.OAK_PLANKS.id);
        }

        this.setBlock(x, y, z, BLOCKS.GRASS.id);
        for (let cy = 0; cy < y; cy++) {
          this.setBlock(x, cy, z, BLOCKS.DIRT.id);
        }
      }
    }
  }

  // Generate dock area
  private generateDock(x1: number, z1: number, x2: number, z2: number): void {
    const y = 3;

    // Wooden dock platform
    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        // Dock planks
        this.setBlock(x, y, z, BLOCKS.OAK_PLANKS.id);

        // Support posts in water
        if ((x - x1) % 8 === 0 && (z - z1) % 8 === 0) {
          for (let cy = 0; cy < y; cy++) {
            this.setBlock(x, cy, z, BLOCKS.OAK_LOG.id);
          }
        }
      }
    }

    // Add some boats (simple boat shape)
    this.buildBoat(x1 + 10, y, z2 + 5);
    this.buildBoat(x2 - 10, y, z2 + 8);
  }

  // Build a simple boat
  private buildBoat(x: number, y: number, z: number): void {
    // Hull
    for (let dz = -3; dz <= 3; dz++) {
      this.setBlock(x, y, z + dz, BLOCKS.OAK_PLANKS.id);
      if (Math.abs(dz) < 3) {
        this.setBlock(x - 1, y, z + dz, BLOCKS.OAK_PLANKS.id);
        this.setBlock(x + 1, y, z + dz, BLOCKS.OAK_PLANKS.id);
      }
    }
    // Mast
    this.setBlock(x, y + 1, z, BLOCKS.OAK_LOG.id);
    this.setBlock(x, y + 2, z, BLOCKS.OAK_LOG.id);
    this.setBlock(x, y + 3, z, BLOCKS.OAK_LOG.id);
  }

  // Generate structures
  private generateStructures(): void {
    for (const [name, structure] of Object.entries(this.config.structures!)) {
      const [x, z] = structure.position;
      const y = this.heightMap[x]?.[z] ?? 3;

      console.log(`  Building structure: ${name} at (${x}, ${y}, ${z})`);

      switch (name) {
        case 'synagogue':
          this.buildSynagogue(x, y + 1, z);
          break;
        case 'mary_house':
          this.buildHouse(x, y + 1, z, 8, 8);
          break;
        case 'manger':
          this.buildManger(x, y + 1, z);
          break;
        case 'inn':
          this.buildInn(x, y + 1, z);
          break;
        case 'shepherd_watchtower':
          this.buildWatchtower(x, y + 1, z);
          break;
        case 'feast_hall':
          this.buildFeastHall(x, y + 1, z);
          break;
        case 'village_well':
          this.buildWell(x, y + 1, z);
          break;
        case 'preaching_shore':
          this.buildPreachingArea(x, y + 1, z);
          break;
        case 'docks':
          // Already handled in dock district
          break;
      }
    }
  }

  // Build synagogue
  private buildSynagogue(x: number, y: number, z: number): void {
    const width = 14;
    const depth = 18;
    const height = 7;

    // Floor
    for (let dx = 0; dx < width; dx++) {
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x + dx, y, z + dz, BLOCKS.SMOOTH_STONE.id);
      }
    }

    // Walls (stone bricks)
    for (let dy = 1; dy <= height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        this.setBlock(x + dx, y + dy, z, BLOCKS.STONE_BRICKS.id);
        this.setBlock(x + dx, y + dy, z + depth - 1, BLOCKS.STONE_BRICKS.id);
      }
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x, y + dy, z + dz, BLOCKS.STONE_BRICKS.id);
        this.setBlock(x + width - 1, y + dy, z + dz, BLOCKS.STONE_BRICKS.id);
      }
    }

    // Roof
    for (let dx = 0; dx < width; dx++) {
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x + dx, y + height + 1, z + dz, BLOCKS.TERRACOTTA.id);
      }
    }

    // Grand entrance
    const doorX = x + Math.floor(width / 2);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = 1; dy <= 4; dy++) {
        delete this.blocks[`${doorX + dx},${y + dy},${z}`];
      }
    }

    // Windows
    for (let dz = 4; dz < depth - 4; dz += 4) {
      this.setBlock(x, y + 3, z + dz, BLOCKS.GLASS.id);
      this.setBlock(x, y + 4, z + dz, BLOCKS.GLASS.id);
      this.setBlock(x + width - 1, y + 3, z + dz, BLOCKS.GLASS.id);
      this.setBlock(x + width - 1, y + 4, z + dz, BLOCKS.GLASS.id);
    }

    // Pillars at entrance
    this.buildPillar(x + Math.floor(width / 2) - 3, y + 1, z - 1);
    this.buildPillar(x + Math.floor(width / 2) + 3, y + 1, z - 1);
  }

  // Build manger (stable)
  private buildManger(x: number, y: number, z: number): void {
    const width = 10;
    const depth = 8;

    // Floor (dirt/hay)
    for (let dx = 0; dx < width; dx++) {
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x + dx, y, z + dz, BLOCKS.DIRT.id);
        if (dx > 2 && dx < width - 2 && dz > 2 && dz < depth - 2) {
          this.setBlock(x + dx, y, z + dz, BLOCKS.HAY.id);
        }
      }
    }

    // Simple wooden structure
    // Posts
    this.setBlock(x, y + 1, z, BLOCKS.OAK_LOG.id);
    this.setBlock(x, y + 2, z, BLOCKS.OAK_LOG.id);
    this.setBlock(x + width - 1, y + 1, z, BLOCKS.OAK_LOG.id);
    this.setBlock(x + width - 1, y + 2, z, BLOCKS.OAK_LOG.id);
    this.setBlock(x, y + 1, z + depth - 1, BLOCKS.OAK_LOG.id);
    this.setBlock(x, y + 2, z + depth - 1, BLOCKS.OAK_LOG.id);
    this.setBlock(x + width - 1, y + 1, z + depth - 1, BLOCKS.OAK_LOG.id);
    this.setBlock(x + width - 1, y + 2, z + depth - 1, BLOCKS.OAK_LOG.id);

    // Roof beams and thatch
    for (let dx = 0; dx < width; dx++) {
      this.setBlock(x + dx, y + 3, z, BLOCKS.OAK_PLANKS.id);
      this.setBlock(x + dx, y + 3, z + depth - 1, BLOCKS.OAK_PLANKS.id);
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x + dx, y + 4, z + dz, BLOCKS.HAY.id);
      }
    }
  }

  // Build inn
  private buildInn(x: number, y: number, z: number): void {
    // Two-story building
    this.buildHouse(x, y, z, 12, 10);
    // Add second floor
    for (let dx = 0; dx < 12; dx++) {
      for (let dz = 0; dz < 10; dz++) {
        this.setBlock(x + dx, y + 5, z + dz, BLOCKS.OAK_PLANKS.id);
      }
    }
    // Second floor walls
    for (let dy = 6; dy <= 9; dy++) {
      for (let dx = 0; dx < 12; dx++) {
        this.setBlock(x + dx, y + dy, z, BLOCKS.SANDSTONE.id);
        this.setBlock(x + dx, y + dy, z + 9, BLOCKS.SANDSTONE.id);
      }
      for (let dz = 0; dz < 10; dz++) {
        this.setBlock(x, y + dy, z + dz, BLOCKS.SANDSTONE.id);
        this.setBlock(x + 11, y + dy, z + dz, BLOCKS.SANDSTONE.id);
      }
    }
    // Roof
    for (let dx = 0; dx < 12; dx++) {
      for (let dz = 0; dz < 10; dz++) {
        this.setBlock(x + dx, y + 10, z + dz, BLOCKS.TERRACOTTA.id);
      }
    }
  }

  // Build watchtower
  private buildWatchtower(x: number, y: number, z: number): void {
    const height = 12;

    // Tower base
    for (let dy = 0; dy < height; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          if (Math.abs(dx) === 1 || Math.abs(dz) === 1) {
            this.setBlock(x + dx, y + dy, z + dz, BLOCKS.COBBLESTONE.id);
          }
        }
      }
    }

    // Platform
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        this.setBlock(x + dx, y + height, z + dz, BLOCKS.OAK_PLANKS.id);
      }
    }

    // Railing
    for (let dx = -2; dx <= 2; dx++) {
      this.setBlock(x + dx, y + height + 1, z - 2, BLOCKS.OAK_LOG.id);
      this.setBlock(x + dx, y + height + 1, z + 2, BLOCKS.OAK_LOG.id);
    }
    for (let dz = -2; dz <= 2; dz++) {
      this.setBlock(x - 2, y + height + 1, z + dz, BLOCKS.OAK_LOG.id);
      this.setBlock(x + 2, y + height + 1, z + dz, BLOCKS.OAK_LOG.id);
    }
  }

  // Build feast hall
  private buildFeastHall(x: number, y: number, z: number): void {
    const width = 20;
    const depth = 14;
    const height = 8;

    // Floor
    for (let dx = 0; dx < width; dx++) {
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x + dx, y, z + dz, BLOCKS.SMOOTH_STONE.id);
      }
    }

    // Walls
    for (let dy = 1; dy <= height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        this.setBlock(x + dx, y + dy, z, BLOCKS.SANDSTONE.id);
        this.setBlock(x + dx, y + dy, z + depth - 1, BLOCKS.SANDSTONE.id);
      }
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x, y + dy, z + dz, BLOCKS.SANDSTONE.id);
        this.setBlock(x + width - 1, y + dy, z + dz, BLOCKS.SANDSTONE.id);
      }
    }

    // Roof
    for (let dx = 0; dx < width; dx++) {
      for (let dz = 0; dz < depth; dz++) {
        this.setBlock(x + dx, y + height + 1, z + dz, BLOCKS.TERRACOTTA.id);
      }
    }

    // Grand entrance
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = 1; dy <= 5; dy++) {
        delete this.blocks[`${x + Math.floor(width / 2) + dx},${y + dy},${z}`];
      }
    }

    // Long tables inside
    for (let dz = 3; dz < depth - 3; dz++) {
      this.setBlock(x + 4, y + 1, z + dz, BLOCKS.OAK_PLANKS.id);
      this.setBlock(x + width - 5, y + 1, z + dz, BLOCKS.OAK_PLANKS.id);
    }

    // Windows
    for (let dx = 4; dx < width - 4; dx += 4) {
      this.setBlock(x + dx, y + 3, z, BLOCKS.GLASS.id);
      this.setBlock(x + dx, y + 4, z, BLOCKS.GLASS.id);
    }
  }

  // Build well
  private buildWell(x: number, y: number, z: number): void {
    // Stone base
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        this.setBlock(x + dx, y, z + dz, BLOCKS.COBBLESTONE.id);
        if (Math.abs(dx) === 1 || Math.abs(dz) === 1) {
          this.setBlock(x + dx, y + 1, z + dz, BLOCKS.COBBLESTONE.id);
        } else {
          this.setBlock(x, y + 1, z, BLOCKS.WATER.id);
        }
      }
    }

    // Posts and roof
    this.setBlock(x - 1, y + 2, z - 1, BLOCKS.OAK_LOG.id);
    this.setBlock(x + 1, y + 2, z - 1, BLOCKS.OAK_LOG.id);
    this.setBlock(x - 1, y + 2, z + 1, BLOCKS.OAK_LOG.id);
    this.setBlock(x + 1, y + 2, z + 1, BLOCKS.OAK_LOG.id);

    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        this.setBlock(x + dx, y + 3, z + dz, BLOCKS.OAK_PLANKS.id);
      }
    }
  }

  // Build preaching area
  private buildPreachingArea(x: number, y: number, z: number): void {
    // Raised platform
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        this.setBlock(x + dx, y, z + dz, BLOCKS.SMOOTH_STONE.id);
      }
    }

    // Seating stones
    for (let row = 0; row < 4; row++) {
      for (let seat = -4 - row; seat <= 4 + row; seat++) {
        this.setBlock(x + seat, y - row, z - 5 - row * 2, BLOCKS.STONE.id);
      }
    }
  }

  // Generate portals
  private generatePortals(): void {
    for (const portal of this.config.portals) {
      const [px, pz] = portal.position;
      const py = (this.heightMap[px]?.[pz] ?? 3) + 1;

      console.log(`  Building portal: ${portal.id} to ${portal.target} at (${px}, ${py}, ${pz})`);

      // Portal frame (3 wide, 4 tall)
      // Left pillar
      for (let dy = 0; dy < 4; dy++) {
        this.setBlock(px - 1, py + dy, pz, BLOCKS.STONE_BRICKS.id);
      }
      // Right pillar
      for (let dy = 0; dy < 4; dy++) {
        this.setBlock(px + 1, py + dy, pz, BLOCKS.STONE_BRICKS.id);
      }
      // Top
      for (let dx = -1; dx <= 1; dx++) {
        this.setBlock(px + dx, py + 4, pz, BLOCKS.STONE_BRICKS.id);
      }

      // Portal interior (blue blocks)
      for (let dy = 0; dy < 4; dy++) {
        this.setBlock(px, py + dy, pz, BLOCKS.PORTAL_BLUE.id);
      }

      // Clear area in front of portal (crowd buffer)
      for (let dx = -3; dx <= 3; dx++) {
        for (let dz = 1; dz <= 4; dz++) {
          for (let dy = 1; dy <= 5; dy++) {
            delete this.blocks[`${px + dx},${py + dy},${pz + dz}`];
          }
        }
      }
    }
  }

  // Generate roads connecting structures
  private generateRoads(): void {
    if (!this.config.structures) return;

    const positions = Object.values(this.config.structures).map(s => s.position);

    // Connect all structures with paths
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        this.carveRoad(positions[i], positions[j]);
      }
    }

    // Connect portals to nearest structure
    for (const portal of this.config.portals) {
      if (positions.length > 0) {
        let nearest = positions[0];
        let minDist = Infinity;
        for (const pos of positions) {
          const dist = Math.abs(pos[0] - portal.position[0]) + Math.abs(pos[1] - portal.position[1]);
          if (dist < minDist) {
            minDist = dist;
            nearest = pos;
          }
        }
        this.carveRoad(portal.position, nearest);
      }
    }

    console.log('  Roads generated');
  }

  // Carve a road between two points
  private carveRoad(from: [number, number], to: [number, number]): void {
    const [x1, z1] = from;
    const [x2, z2] = to;

    // Simple straight-line path with some smoothing
    const dx = x2 - x1;
    const dz = z2 - z1;
    const steps = Math.max(Math.abs(dx), Math.abs(dz));

    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 0 : i / steps;
      const x = Math.floor(x1 + dx * t);
      const z = Math.floor(z1 + dz * t);

      // Path width of 3
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const px = x + ox;
          const pz = z + oz;

          if (px >= 0 && px < this.config.size[0] && pz >= 0 && pz < this.config.size[1]) {
            const py = this.heightMap[px]?.[pz] ?? 3;

            // Only place path if not inside a building
            const existingBlock = this.getBlock(px, py + 1, pz);
            if (!existingBlock || existingBlock === BLOCKS.GRASS_TALL.id) {
              this.setBlock(px, py, pz, BLOCKS.PATH.id);
            }
          }
        }
      }
    }
  }

  // Add vegetation
  private addVegetation(): void {
    const [sizeX, sizeZ] = this.config.size;
    const rand = seededRandom(this.seed + 300);

    for (let x = 0; x < sizeX; x++) {
      for (let z = 0; z < sizeZ; z++) {
        // Skip if in a district
        let inDistrict = false;
        for (const district of Object.values(this.config.districts)) {
          if (this.isInDistrict(x, z, district.bounds)) {
            inDistrict = true;
            break;
          }
        }
        if (inDistrict) continue;

        const y = this.heightMap[x]?.[z] ?? 3;
        const block = this.getBlock(x, y, z);

        // Only add to grass
        if (block !== BLOCKS.GRASS.id) continue;

        // Random trees
        if (rand() < 0.01) {
          this.buildTree(x, y + 1, z, 'oak');
        }
        // Random grass tufts
        else if (rand() < 0.05) {
          this.setBlock(x, y + 1, z, BLOCKS.GRASS_TALL.id);
        }
      }
    }

    console.log('  Vegetation added');
  }

  // Export map data
  private exportMap(): MapData {
    const blockTypes: BlockType[] = Object.values(BLOCKS).map(b => ({
      id: b.id,
      name: b.name,
      textureUri: b.textureUri,
      isCustom: false,
      isMultiTexture: b.isMultiTexture,
      ...(b.isLiquid ? { isLiquid: true } : {})
    }));

    return {
      blockTypes,
      blocks: this.blocks
    };
  }
}

// ============================================================================
// SAVE MAP FUNCTION
// ============================================================================

export function saveMap(mapData: MapData, outputPath: string): void {
  const json = JSON.stringify(mapData, null, 2);
  fs.writeFileSync(outputPath, json);
  console.log(`Map saved to: ${outputPath}`);
  console.log(`Total blocks: ${Object.keys(mapData.blocks).length}`);
}
