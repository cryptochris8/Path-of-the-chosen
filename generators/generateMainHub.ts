/**
 * MainHub Map Generator - Holy Land Overworld
 * Central hub with portals to all biblical locations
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
};

async function generate() {
  console.log('===========================================');
  console.log('  Generating MainHub - Holy Land Overworld');
  console.log('===========================================\n');

  const generator = new MapGenerator(config, 42);
  const mapData = generator.generate();

  // Ensure output directory exists
  const outputDir = path.join(__dirname, '..', 'assets', 'maps');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputPath = path.join(outputDir, 'mainhub.json');
  saveMap(mapData, outputPath);

  console.log('\nMainHub map generation complete!');
}

generate().catch(console.error);
