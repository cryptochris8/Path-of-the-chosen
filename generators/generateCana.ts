/**
 * Cana Map Generator
 * Site of the Wedding at Cana with feast hall, vineyards, and village well
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { MapGenerator, saveMap } from './mapUtils.js';
import type { MapConfig } from './mapUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config: MapConfig = {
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
};

async function generate() {
  console.log('===========================================');
  console.log('  Generating Cana - Wedding Miracle Site');
  console.log('===========================================\n');

  const generator = new MapGenerator(config, 3003);
  const mapData = generator.generate();

  // Ensure output directory exists
  const outputDir = path.join(__dirname, '..', 'assets', 'maps');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputPath = path.join(outputDir, 'cana.json');
  saveMap(mapData, outputPath);

  console.log('\nCana map generation complete!');
}

generate().catch(console.error);
