/**
 * Sea of Galilee Map Generator
 * Shoreline with docks, boats, and preaching area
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
};

async function generate() {
  console.log('===========================================');
  console.log('  Generating Sea of Galilee - Shore');
  console.log('===========================================\n');

  const generator = new MapGenerator(config, 4004);
  const mapData = generator.generate();

  // Ensure output directory exists
  const outputDir = path.join(__dirname, '..', 'assets', 'maps');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputPath = path.join(outputDir, 'seaofgalilee.json');
  saveMap(mapData, outputPath);

  console.log('\nSea of Galilee map generation complete!');
}

generate().catch(console.error);
