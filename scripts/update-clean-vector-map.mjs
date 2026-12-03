import fs from 'node:fs';
import path from 'node:path';

const MAPS_DIR = path.resolve('Y:\\Cyberpunk item list\\data\\maps');
const PINS_PATH = path.resolve('Y:\\Cyberpunk item list\\data\\map-pins.json');

// Delete ugly watermarked PowerPyx map and tiny thumb
for (const old of ['night-city-ingame.jpg', 'night-city-ingame.png']) {
  fs.rmSync(path.join(MAPS_DIR, old), { force: true });
}

const doc = JSON.parse(fs.readFileSync(PINS_PATH, 'utf8'));

// Hand-calibrated (xInGame, yInGame) coordinates directly matching night-city-vector.jpg (3944x5175)
const VECTOR_COORDS = {
  // Unmarked Weapons (Base Game)
  'pin-guts': { x: 44.5, y: 54.5 },            // Corpo Plaza / Memorial Park center circle
  'pin-bfc-9000': { x: 84.5, y: 84.0 },        // Petrochem Dam overlook (SE of Rancho Coronado)
  'pin-shingen-mark-v': { x: 65.5, y: 69.5 },  // Arasaka Industrial Park (Arroyo)
  'pin-skippy': { x: 54.5, y: 58.0 },          // Vista del Rey alley
  'pin-lizzie': { x: 52.0, y: 31.5 },          // Kabuki (Lizzie's Bar)
  'pin-genjiroh-estate': { x: 74.0, y: 45.0 }, // North Oak Arasaka Estate
  'pin-plan-b': { x: 95.5, y: 74.0 },          // Badlands Landfill (east edge)
  'pin-fenrir': { x: 45.0, y: 22.5 },          // Northside Docks / Maelstrom warehouse
  // Unmarked Weapons (Dogtown / PL)
  'pin-rook': { x: 42.5, y: 82.0 },            // Dogtown Obelisk roundabout
  'pin-kappa-xmod2': { x: 36.5, y: 86.5 },     // Dogtown south of Tranquil Terrace
  'pin-kyubi-xmod2': { x: 38.5, y: 84.8 },     // Dogtown Golden Pacific pool
  'pin-achilles-xmod2': { x: 42.0, y: 83.8 },  // Across from Heavy Hearts
  'pin-claw-xmod2': { x: 43.2, y: 84.2 },      // Top of Heavy Hearts pyramid
  'pin-baseball-bat-xmod2': { x: 42.6, y: 84.8 }, // Walkway across from Heavy Hearts
  'pin-pozhar-xmod2': { x: 37.0, y: 83.0 },    // The Stacks orange crane
  'pin-ma70-xmod2': { x: 33.5, y: 87.2 },      // Luxor High Wellness Spa
  'pin-cut-o-matic-xmod2': { x: 34.5, y: 88.8 }, // Terra Cognita shuttle exhibit
  'pin-sparky': { x: 33.2, y: 89.5 },          // Terra Cognita Scav base
  'pin-guillotine-xmod2': { x: 39.2, y: 82.6 }, // Stacked containers near Lina Malina's
  // Unmarked Vehicles
  'pin-itsumade': { x: 50.5, y: 21.5 },        // Northside All Foods locked garage
  'pin-hoon': { x: 53.0, y: 18.5 },            // Northern Northside warehouse
  'pin-murkmobile': { x: 95.5, y: 48.0 },      // Eastern Badlands tunnel (switch to Satellite for full Badlands)
  'pin-grand-butte': { x: 95.5, y: 58.0 },     // Badlands Desert Film Set (east)
  'pin-demiurge': { x: 14.0, y: 95.0 },        // Biotechnica Flats Protein Farm
  // Pets & Clothes
  'pin-nibbles': { x: 40.5, y: 35.5 },         // Little China Megabuilding H10
  'pin-trauma-uniform': { x: 38.8, y: 33.2 },  // Little China Kashuu Hanten
  // Balatro 10 Jokers
  'pin-balatro-1': { x: 77.5, y: 41.5 },       // #1 North Oak Columbarium bus stop
  'pin-balatro-2': { x: 74.5, y: 43.0 },       // #2 North Oak roundabout statue
  'pin-balatro-3': { x: 42.0, y: 34.5 },       // #3 Little China / Kabuki Misty's Esoterica
  'pin-balatro-4': { x: 52.0, y: 61.5 },       // #4 Delamain HQ roof (Vista del Rey)
  'pin-balatro-5': { x: 29.5, y: 48.5 },       // #5 Downtown Canary Plaza dock
  'pin-balatro-6': { x: 33.0, y: 51.0 },       // #6 Downtown Jinguji store
  'pin-balatro-7': { x: 44.5, y: 53.2 },       // #7 Corpo Plaza roundabout canopy
  'pin-balatro-8': { x: 58.5, y: 46.8 },       // #8 Japantown Jig-Jig St statue
  'pin-balatro-9': { x: 59.5, y: 47.6 },       // #9 Jig-Jig St kissing-lips club
  'pin-balatro-10': { x: 57.5, y: 44.5 },      // #10 Japantown ramen shop backroom
  // Easter Eggs
  'pin-dev-room': { x: 51.5, y: 34.0 },        // Kabuki Market code 605185
  'pin-blade-runner': { x: 55.5, y: 59.5 },    // Vista del Rey Advocet Hotel
  'pin-edgerunners': { x: 60.5, y: 67.0 },     // Arroyo Megabuilding H4
  'pin-mad-max': { x: 18.5, y: 94.5 },         // Biotechnica Flats War Rig
  'pin-gta-train': { x: 95.5, y: 65.0 },       // Eastern Badlands train tunnel
  'pin-t2-canal': { x: 58.0, y: 79.0 },        // Pacifica/Rancho drainage canal
  'pin-dark-souls': { x: 35.5, y: 88.0 },      // Dogtown Terra Cognita bonfire
  'pin-indy-fridge': { x: 95.5, y: 75.5 }      // Badlands Landfill fridge
};

for (const pin of doc.pins) {
  const c = VECTOR_COORDS[pin.id];
  if (c) {
    pin.xInGame = c.x;
    pin.yInGame = c.y;
  }
}

doc.maps = [
  {
    id: 'ingame',
    label: 'District & Road Map',
    image: 'night-city-vector.jpg',
    width: 3944,
    height: 5175
  },
  {
    id: 'satellite',
    label: 'Satellite (Full Badlands)',
    image: 'night-city-2077.jpg',
    width: 3157,
    height: 3010
  }
];

fs.writeFileSync(PINS_PATH, JSON.stringify(doc, null, 2), 'utf8');
console.log('Switched to clean 4K District & Road Map + Satellite Map with calibrated coordinates.');
