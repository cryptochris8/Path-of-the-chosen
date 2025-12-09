/**
 * Bethlehem Map Generator
 * Birthplace of Jesus with manger, inn, shepherd fields, and watchtower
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
};

async function generate() {
  console.log('===========================================');
  console.log('  Generating Bethlehem - City of David');
  console.log('===========================================\n');

  const generator = new MapGenerator(config, 2002);
  const mapData = generator.generate();

  // Ensure output directory exists
  const outputDir = path.join(__dirname, '..', 'assets', 'maps');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputPath = path.join(outputDir, 'bethlehem.json');
  saveMap(mapData, outputPath);

  console.log('\nBethlehem map generation complete!');
}

generate().catch(console.error);
