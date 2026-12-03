import fs from 'node:fs';
import path from 'node:path';

const PINS_PATH = path.resolve('Y:\\Cyberpunk item list\\data\\map-pins.json');
const doc = JSON.parse(fs.readFileSync(PINS_PATH, 'utf8'));

// Calibrated affine mapping from night-city-2077.jpg (satellite) -> night-city-ingame.jpg (in-game 2D road map)
// Anchor points verified visually:
// - All Foods: (55.0, 13.8) -> (44.2, 17.5)
// - H10: (49.4, 34.4) -> (41.8, 31.4)
// - Corpo Plaza: (51.2, 54.0) -> (41.8, 41.2)
// - Stadium: (53.0, 82.0) -> (42.6, 56.0)
// - Columbarium: (78.6, 31.8) -> (55.2, 31.0)
// - Protein Farm: (31.0, 95.8) -> (28.5, 67.5)
const OVERRIDES_INGAME = {
  'pin-murkmobile': { x: 75.5, y: 40.2 },
  'pin-grand-butte': { x: 78.2, y: 46.8 },
  'pin-plan-b': { x: 64.5, y: 49.0 },
  'pin-indy-fridge': { x: 66.0, y: 49.8 },
  'pin-gta-train': { x: 79.0, y: 51.0 },
  'pin-demiurge': { x: 28.5, y: 69.0 },
  'pin-mad-max': { x: 32.0, y: 67.5 },
  'pin-bfc-9000': { x: 57.5, y: 58.2 }
};

for (const pin of doc.pins) {
  if (OVERRIDES_INGAME[pin.id]) {
    pin.xInGame = OVERRIDES_INGAME[pin.id].x;
    pin.yInGame = OVERRIDES_INGAME[pin.id].y;
  } else {
    // Linear transform calibrated to city core landmarks
    const xIn = Number((13.0 + pin.x * 0.56).toFixed(1));
    const yIn = Number((11.5 + pin.y * 0.545).toFixed(1));
    pin.xInGame = Math.max(5, Math.min(95, xIn));
    pin.yInGame = Math.max(5, Math.min(95, yIn));
  }
}

doc.maps = [
  {
    id: 'ingame',
    label: 'In-Game Map',
    image: 'night-city-ingame.jpg',
    width: 1920,
    height: 1867
  },
  {
    id: 'satellite',
    label: 'Satellite',
    image: 'night-city-2077.jpg',
    width: 3157,
    height: 3010
  }
];

fs.writeFileSync(PINS_PATH, JSON.stringify(doc, null, 2), 'utf8');
console.log('Updated map-pins.json with switchable In-Game + Satellite maps for', doc.pins.length, 'pins.');
