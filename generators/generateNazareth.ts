/**
 * Nazareth Map Generator
 * Jesus's hometown with synagogue, Mary's house, farmland, and olive grove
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
};

async function generate() {
  console.log('===========================================');
  console.log('  Generating Nazareth - Village of Jesus');
  console.log('===========================================\n');

  const generator = new MapGenerator(config, 1001);
  const mapData = generator.generate();

  // Ensure output directory exists
  const outputDir = path.join(__dirname, '..', 'assets', 'maps');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputPath = path.join(outputDir, 'nazareth.json');
  saveMap(mapData, outputPath);

  console.log('\nNazareth map generation complete!');
}

generate().catch(console.error);
