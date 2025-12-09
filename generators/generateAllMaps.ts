/**
 * Generate All Biblical Maps for The Walk MMORPG
 * Master generator script that creates all maps
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { MapGenerator, saveMap } from './mapUtils.js';
import type { MapConfig } from './mapUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================================
// MAP CONFIGURATIONS
// ============================================================================

const MAPS: Record<string, { config: MapConfig; seed: number; description: string }> = {
  mainhub: {
    description: 'Holy Land Overworld - Central hub with portals',
    seed: 42,
    config: {
      size: [256, 256],
      terrain: { type: 'plains' },
      districts: {
        central_plaza: {
          type: 'plaza',
          bounds: [[100, 100], [156, 156]]
        }
      },
      structures: {},
      portals: [
        { id: 'nazareth', position: [120, 140], target: 'Nazareth' },
        { id: 'cana', position: [140, 140], target: 'Cana' },
        { id: 'sea', position: [100, 140], target: 'SeaOfGalilee' },
        { id: 'bethlehem', position: [80, 140], target: 'Bethlehem' }
      ]
    }
  },

  nazareth: {
    description: 'Village of Jesus - Synagogue, farmland, olive grove',
    seed: 1001,
    config: {
      size: [256, 256],
      terrain: { type: 'hills_soft' },
      districts: {
        center: {
          type: 'village_core',
          bounds: [[80, 80], [140, 140]]
        },
        fields: {
          type: 'farmland',
          bounds: [[150, 80], [210, 140]]
        },
        olive_grove: {
          type: 'orchard',
          bounds: [[60, 40], [120, 80]]
        }
      },
      structures: {
        synagogue: { position: [110, 110] },
        mary_house: { position: [95, 130] }
      },
      portals: [
        { id: 'return', position: [128, 20], target: 'MainHub' }
      ]
    }
  },

  bethlehem: {
    description: 'City of David - Manger, inn, shepherd fields',
    seed: 2002,
    config: {
      size: [256, 256],
      terrain: { type: 'mixed_hills' },
      districts: {
        manger_zone: {
          type: 'holy_site',
          bounds: [[110, 110], [140, 140]]
        },
        residential: {
          type: 'village',
          bounds: [[70, 90], [110, 130]]
        },
        shepherd_fields: {
          type: 'pasture',
          bounds: [[150, 70], [220, 130]]
        }
      },
      structures: {
        manger: { position: [125, 125] },
        inn: { position: [115, 110] },
        shepherd_watchtower: { position: [180, 100] }
      },
      portals: [
        { id: 'return', position: [128, 20], target: 'MainHub' }
      ]
    }
  },

  cana: {
    description: 'Wedding Miracle Site - Feast hall, vineyards',
    seed: 3003,
    config: {
      size: [256, 256],
      terrain: { type: 'vineyard_hills' },
      districts: {
        feast_hall_zone: {
          type: 'event_hall',
          bounds: [[100, 90], [150, 130]]
        },
        vineyards: {
          type: 'vine_terraces',
          bounds: [[40, 40], [120, 80]]
        }
      },
      structures: {
        feast_hall: { position: [125, 110] },
        village_well: { position: [120, 95] }
      },
      portals: [
        { id: 'return', position: [20, 128], target: 'MainHub' }
      ]
    }
  },

  seaofgalilee: {
    description: 'Shore - Coastline, docks, preaching area',
    seed: 4004,
    config: {
      size: [256, 256],
      terrain: { type: 'coastline' },
      districts: {
        shore: {
          type: 'shoreline',
          bounds: [[0, 150], [256, 256]]
        },
        dock_area: {
          type: 'dock',
          bounds: [[140, 180], [200, 240]]
        }
      },
      structures: {
        preaching_shore: { position: [128, 200] },
        docks: { position: [170, 210] }
      },
      portals: [
        { id: 'return', position: [128, 20], target: 'MainHub' }
      ]
    }
  }
};

// ============================================================================
// GENERATION
// ============================================================================

async function generateAllMaps() {
  console.log('╔═══════════════════════════════════════════════════════════════╗');
  console.log('║      THE WALK - Biblical MMORPG Map Generator                 ║');
  console.log('║                                                               ║');
  console.log('║      Generating all maps for the Holy Land...                 ║');
  console.log('╚═══════════════════════════════════════════════════════════════╝\n');

  // Ensure output directory exists
  const outputDir = path.join(__dirname, '..', 'assets', 'maps');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const results: { name: string; blocks: number; success: boolean }[] = [];

  for (const [name, { config, seed, description }] of Object.entries(MAPS)) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`  Generating: ${name.toUpperCase()}`);
    console.log(`  ${description}`);
    console.log(`${'='.repeat(60)}\n`);

    try {
      const generator = new MapGenerator(config, seed);
      const mapData = generator.generate();

      const outputPath = path.join(outputDir, `${name}.json`);
      saveMap(mapData, outputPath);

      results.push({
        name,
        blocks: Object.keys(mapData.blocks).length,
        success: true
      });

      console.log(`\n✓ ${name} complete!`);
    } catch (error) {
      console.error(`\n✗ Error generating ${name}:`, error);
      results.push({ name, blocks: 0, success: false });
    }
  }

  // Summary
  console.log('\n\n╔═══════════════════════════════════════════════════════════════╗');
  console.log('║                    GENERATION SUMMARY                         ║');
  console.log('╚═══════════════════════════════════════════════════════════════╝\n');

  let totalBlocks = 0;
  for (const result of results) {
    const status = result.success ? '✓' : '✗';
    console.log(`  ${status} ${result.name.padEnd(20)} ${result.blocks.toLocaleString().padStart(10)} blocks`);
    totalBlocks += result.blocks;
  }

  console.log(`\n${'─'.repeat(50)}`);
  console.log(`  TOTAL: ${results.filter(r => r.success).length}/${results.length} maps | ${totalBlocks.toLocaleString()} total blocks`);
  console.log(`\n  Output directory: ${outputDir}`);
  console.log('\n  Maps are ready to be loaded in The Walk!\n');
}

generateAllMaps().catch(console.error);
