import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const MAPS_DIR = path.join(DATA_DIR, 'maps');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const PINS_PATH = path.join(DATA_DIR, 'map-pins.json');

// Remove unused tabletop map if present; keep the official 2077 satellite map
for (const f of fs.readdirSync(MAPS_DIR)) {
  if (f !== 'night-city-2077.jpg' && f !== 'map-meta.json') {
    fs.rmSync(path.join(MAPS_DIR, f), { force: true });
  }
}

// Accurate percentage (x, y) coordinates plotted onto night-city-2077.jpg (3157x3010)
// Specifically covers unmarked / hidden free-roam items + all 10 Balatro Jokers + key Easter Eggs
const pins = [
  // --- UNMARKED / HIDDEN WEAPONS (Base Game) ---
  {
    id: 'pin-guts',
    targetId: 'guts',
    targetType: 'item',
    label: 'Guts (Rebecca\'s Shotgun)',
    category: 'Unmarked Weapon',
    district: 'Corpo Plaza (City Center)',
    fastTravel: 'Memorial Park',
    x: 51.2,
    y: 54.0,
    hint: 'Climb stairs to top grass ring where 3 monks meditate; check the first bush on the left.'
  },
  {
    id: 'pin-bfc-9000',
    targetId: 'bfc-9000',
    targetType: 'item',
    label: 'BFC 9000',
    category: 'Unmarked Weapon',
    district: 'Rancho Coronado (Santo Domingo)',
    fastTravel: 'Dam Viewpoint',
    x: 80.5,
    y: 85.2,
    hint: 'Drop down to the concrete cliff ledge directly below the Petrochem Dam overlook; next to a crashed AV/body.'
  },
  {
    id: 'pin-shingen-mark-v',
    targetId: 'prototype-shingen-mark-v',
    targetType: 'item',
    label: 'Prototype: Shingen Mark V',
    category: 'Unmarked Weapon',
    district: 'Arroyo (Santo Domingo)',
    fastTravel: 'Arasaka Industrial Park',
    x: 69.2,
    y: 69.0,
    hint: 'Inside Arasaka Industrial Park courtyard, open container #667 and disarm the laser mine before looting.'
  },
  {
    id: 'pin-skippy',
    targetId: 'skippy',
    targetType: 'item',
    label: 'Skippy',
    category: 'Unmarked Weapon',
    district: 'Vista del Rey (Heywood)',
    fastTravel: 'College St',
    x: 54.5,
    y: 62.5,
    hint: 'Climb over the fence into the unmarked alley behind the buildings; inside a suitcase next to a corpse.'
  },
  {
    id: 'pin-lizzie',
    targetId: 'lizzie',
    targetType: 'item',
    label: 'Lizzie',
    category: 'Unmarked Weapon',
    district: 'Kabuki (Watson)',
    fastTravel: 'Sutter St (Lizzie\'s Bar)',
    x: 57.4,
    y: 28.8,
    hint: 'After Act 1, go down to Lizzie\'s Bar basement and check the small private room beside Judy\'s BD den.'
  },
  {
    id: 'pin-genjiroh-estate',
    targetId: 'genjiroh',
    targetType: 'item',
    label: 'Genjiroh (Free-Roam Copy)',
    category: 'Unmarked Weapon',
    district: 'North Oak (Westbrook)',
    fastTravel: 'Columbarium / Arasaka Estate',
    x: 72.5,
    y: 41.2,
    hint: 'Jump the wall into the Arasaka Estate in Act 2+; sitting on an office desk inside the main villa.'
  },
  {
    id: 'pin-plan-b',
    targetId: 'plan-b',
    targetType: 'item',
    label: 'Plan B (Dex\'s Body)',
    category: 'Unmarked Weapon',
    district: 'Badlands Landfill',
    fastTravel: 'Medeski Fuel Station',
    x: 86.5,
    y: 74.0,
    hint: 'Drive east into the trash landfill to Dex\'s corpse (near the Kiroshi fridge); loot Plan B directly from him.'
  },
  {
    id: 'pin-fenrir',
    targetId: 'fenrir',
    targetType: 'item',
    label: 'Fenrir',
    category: 'Unmarked Weapon',
    district: 'Northside (Watson)',
    fastTravel: 'Docks',
    x: 51.8,
    y: 16.5,
    hint: 'Inside the Maelstrom dock warehouse (Losing My Religion); sitting on a metal table right beside the kidnapped monk.'
  },
  // --- UNMARKED / HIDDEN WEAPONS (Dogtown / Phantom Liberty) ---
  {
    id: 'pin-rook',
    targetId: 'rook',
    targetType: 'item',
    label: 'Rook (Code 941229)',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Pacifica)',
    fastTravel: 'Kress Street',
    x: 47.0,
    y: 84.8,
    hint: 'Go under the Obelisk roundabout into the maintenance area; open the locked room/locker with code 941229.'
  },
  {
    id: 'pin-kappa-xmod2',
    targetId: 'kappa-x-mod2',
    targetType: 'item',
    label: 'Kappa x-MOD2 (Body 10)',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Pacifica)',
    fastTravel: 'Golden Pacific',
    x: 44.8,
    y: 88.2,
    hint: 'Old diner south of Tranquil Terrace, behind a Body 10 door (accessible after Spy in the Jungle).'
  },
  {
    id: 'pin-kyubi-xmod2',
    targetId: 'kyubi-x-mod2',
    targetType: 'item',
    label: 'Kyubi x-MOD2 (Underwater)',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Pacifica)',
    fastTravel: 'Golden Pacific',
    x: 45.8,
    y: 87.0,
    hint: 'Dive to the bottom of the flooded pool/fountain directly across the street from Golden Pacific.'
  },
  {
    id: 'pin-achilles-xmod2',
    targetId: 'achilles-x-mod2',
    targetType: 'item',
    label: 'Achilles x-MOD2',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Pacifica)',
    fastTravel: 'Longshore Stacks',
    x: 48.5,
    y: 85.8,
    hint: 'On the elevated catwalk across from the Heavy Hearts pyramid; look in the gap at the far end.'
  },
  {
    id: 'pin-claw-xmod2',
    targetId: 'claw-x-mod2',
    targetType: 'item',
    label: 'Claw x-MOD2 (Pyramid Top)',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Pacifica)',
    fastTravel: 'Longshore Stacks',
    x: 49.4,
    y: 86.2,
    hint: 'Double-jump / climb all the way to the very tip/top ledge of the purple Heavy Hearts glass pyramid.'
  },
  {
    id: 'pin-baseball-bat-xmod2',
    targetId: 'baseball-bat-x-mod2',
    targetType: 'item',
    label: 'Baseball Bat x-MOD2',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Pacifica)',
    fastTravel: 'Longshore Stacks',
    x: 48.8,
    y: 86.6,
    hint: 'Inside a crate on the upper pedestrian walkway directly across from the Heavy Hearts club.'
  },
  {
    id: 'pin-pozhar-xmod2',
    targetId: 'pozhar-x-mod2',
    targetType: 'item',
    label: 'Pozhar x-MOD2 (After Midnight)',
    category: 'Unmarked Weapon',
    district: 'Dogtown (The Stacks)',
    fastTravel: 'Longshore Stacks',
    x: 44.2,
    y: 85.4,
    hint: 'Wait until after midnight; climb the orange crane in the Stacks to drop into the secret rooftop party.'
  },
  {
    id: 'pin-ma70-xmod2',
    targetId: 'ma70-hb-x-mod2',
    targetType: 'item',
    label: 'MA70 HB x-MOD2 (Body 10)',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Pacifica)',
    fastTravel: 'Luxor High Wellness Spa',
    x: 42.2,
    y: 89.2,
    hint: 'Force open the crashed helicopter wreckage (Body 10) near the Luxor High Wellness Spa.'
  },
  {
    id: 'pin-cut-o-matic-xmod2',
    targetId: 'cut-o-matic-x-mod2',
    targetType: 'item',
    label: 'Cut-o-Matic x-MOD2',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Terra Cognita)',
    fastTravel: 'Terra Cognita',
    x: 43.2,
    y: 90.4,
    hint: 'Loot from the body leaning near the ruined space shuttle exhibit in Terra Cognita.'
  },
  {
    id: 'pin-sparky',
    targetId: 'sparky',
    targetType: 'item',
    label: 'Sparky',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Terra Cognita)',
    fastTravel: 'Terra Cognita',
    x: 42.6,
    y: 91.0,
    hint: 'Clear the Scavenger base with the spaceship-shaped roof in Terra Cognita; upstairs armory.'
  },
  {
    id: 'pin-guillotine-xmod2',
    targetId: 'guillotine-x-mod2',
    targetType: 'item',
    label: 'Guillotine x-MOD2',
    category: 'Unmarked Weapon',
    district: 'Dogtown (Pacifica)',
    fastTravel: 'Longshore Stacks',
    x: 45.4,
    y: 84.5,
    hint: 'Climb the stacked shipping containers near Lina Malina\'s place to find the hidden drug lab.'
  },
  // --- UNMARKED / FREE-ROAM VEHICLES ---
  {
    id: 'pin-itsumade',
    targetId: 'arch-itsumade',
    targetType: 'item',
    label: 'Arch "Itsumade" (Code 0214)',
    category: 'Unmarked Vehicle',
    district: 'Northside (Watson)',
    fastTravel: 'All Foods Plant',
    x: 55.0,
    y: 13.8,
    hint: 'Small locked garage directly across from All Foods Plant; enter keypad code 0214 to claim the bike.'
  },
  {
    id: 'pin-hoon',
    targetId: 'type-66-hoon',
    targetType: 'item',
    label: 'Type-66 "Hoon"',
    category: 'Unmarked Vehicle',
    district: 'Northside (Watson)',
    fastTravel: 'Pershing St / Northside',
    x: 56.6,
    y: 12.2,
    hint: 'Inside an open industrial warehouse in northern Northside; keys are in a box in the rubble to the left.'
  },
  {
    id: 'pin-murkmobile',
    targetId: 'caliburn-murkmobile',
    targetType: 'item',
    label: 'Caliburn "Murkmobile" (SC 40)',
    category: 'Unmarked Vehicle',
    district: 'Badlands (Eastern Tunnel)',
    fastTravel: 'Sunset Motel',
    x: 88.2,
    y: 26.5,
    hint: 'After Ghost Town & Street Cred 40, drive into the long cave tunnel; inside the open shipping container.'
  },
  {
    id: 'pin-grand-butte',
    targetId: 'colby-grand-butte',
    targetType: 'item',
    label: 'Colby "Grand Butte"',
    category: 'Unmarked Vehicle',
    district: 'Badlands (Desert Film Set)',
    fastTravel: 'Desert Film Set',
    x: 91.5,
    y: 44.0,
    hint: 'Sitting free to claim in the middle of the abandoned Desert Film Set in the Badlands.'
  },
  {
    id: 'pin-demiurge',
    targetId: 'mackinaw-demiurge',
    targetType: 'item',
    label: 'Mackinaw "Demiurge" (FF:06:B5)',
    category: 'Unmarked Vehicle',
    district: 'Biotechnica Flats (Badlands)',
    fastTravel: 'Protein Farm',
    x: 31.0,
    y: 95.8,
    hint: 'Abandoned church & desert mattress south of Protein Farm; wait on mattress at 04:00 AM.'
  },
  // --- PETS & UNMARKED CLOTHES ---
  {
    id: 'pin-nibbles',
    targetId: 'nibbles-the-cat',
    targetType: 'item',
    label: 'Nibbles the Cat (Bowl)',
    category: 'Pet / Clothes',
    district: 'Little China (Watson)',
    fastTravel: 'Megabuilding H10: Atrium',
    x: 49.4,
    y: 34.4,
    hint: 'Exit V\'s H10 apartment, turn left down the hallway around the corner to the trash chute; fill the cat bowl.'
  },
  {
    id: 'pin-trauma-uniform',
    targetId: 'trauma-team-uniform',
    targetType: 'item',
    label: 'Trauma Drama Arcade (440,000+)',
    category: 'Pet / Clothes',
    district: 'Little China (Watson)',
    fastTravel: 'Bradbury & Buran',
    x: 48.2,
    y: 31.8,
    hint: 'Play the Trauma Drama cabinet at Kashuu Hanten, beat 440,000 pts, then apply on V\'s apartment PC.'
  },
  // --- BALATRO: ALL 10 SEQUENTIAL JOKERS ---
  {
    id: 'pin-balatro-1',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #1: Ride the Bus',
    category: 'Balatro Joker',
    district: 'North Oak (Westbrook)',
    fastTravel: 'Columbarium',
    x: 78.6,
    y: 31.8,
    hint: 'Joker #1 (collect in order!): Bus stop shelter right outside the North Oak Columbarium.'
  },
  {
    id: 'pin-balatro-2',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #2: Golden Joker',
    category: 'Balatro Joker',
    district: 'North Oak (Westbrook)',
    fastTravel: 'Columbarium',
    x: 76.2,
    y: 33.4,
    hint: 'Joker #2: Golden bird/animal statue in the roundabout just below the Columbarium.'
  },
  {
    id: 'pin-balatro-3',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #3: Lucky Cat',
    category: 'Balatro Joker',
    district: 'Little China / Kabuki (Watson)',
    fastTravel: 'Bradbury & Buran',
    x: 50.8,
    y: 33.2,
    hint: 'Joker #3: Inside/around Misty\'s Esoterica shop next to Viktor\'s clinic.'
  },
  {
    id: 'pin-balatro-4',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #4: Driver\'s License',
    category: 'Balatro Joker',
    district: 'Vista del Rey / Downtown',
    fastTravel: 'Delamain HQ',
    x: 52.8,
    y: 66.2,
    hint: 'Joker #4: Climb onto the roof of Delamain HQ right above the main front doorway.'
  },
  {
    id: 'pin-balatro-5',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #5: Splash (Underwater)',
    category: 'Balatro Joker',
    district: 'Corpo Plaza (City Center)',
    fastTravel: 'Canary Plaza',
    x: 45.2,
    y: 47.4,
    hint: 'Joker #5: Take the ladder down into the water near Canary Plaza and dive to the bottom by the docks.'
  },
  {
    id: 'pin-balatro-6',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #6: Spare Trousers',
    category: 'Balatro Joker',
    district: 'Downtown (City Center)',
    fastTravel: 'Halsey & MLK',
    x: 48.0,
    y: 50.6,
    hint: 'Joker #6: Inside the Jinguji clothing store, behind the main counter partition behind the clerk.'
  },
  {
    id: 'pin-balatro-7',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #7: Hologram',
    category: 'Balatro Joker',
    district: 'Corpo Plaza (City Center)',
    fastTravel: 'Corpo Plaza: Apartment',
    x: 50.2,
    y: 52.4,
    hint: 'Joker #7: Climb to the central glass-and-metal roof canopy in the middle of the City Center roundabout.'
  },
  {
    id: 'pin-balatro-8',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #8: Sixth Sense',
    category: 'Balatro Joker',
    district: 'Japantown (Westbrook)',
    fastTravel: 'Jig-Jig Street',
    x: 62.6,
    y: 42.6,
    hint: 'Joker #8: Fast travel to Jig-Jig Street, turn around, and check the base of the giant four-armed statue.'
  },
  {
    id: 'pin-balatro-9',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #9: Lusty Joker',
    category: 'Balatro Joker',
    district: 'Japantown (Westbrook)',
    fastTravel: 'Jig-Jig Street',
    x: 63.4,
    y: 43.4,
    hint: 'Joker #9: Enter the small strip club with the glowing kissing-lips neon sign on Jig-Jig Street; check near the bar.'
  },
  {
    id: 'pin-balatro-10',
    targetId: 'ee-balatro-jokers',
    targetType: 'easter-egg',
    label: 'Balatro #10: Ramen + T-Shirt',
    category: 'Balatro Joker',
    district: 'Japantown (Westbrook)',
    fastTravel: 'Cherry Blossom Market',
    x: 61.8,
    y: 40.4,
    hint: 'Joker #10: Backroom of the ramen/food shop near Rainbow Cadenza (also grab the Joker of Night City T-shirt!).'
  },
  // --- OTHER HIDDEN EASTER EGGS ---
  {
    id: 'pin-dev-room',
    targetId: 'ee-dev-room',
    targetType: 'easter-egg',
    label: 'Dev Secret Room (605185)',
    category: 'Easter Egg',
    district: 'Kabuki (Watson)',
    fastTravel: 'Kabuki Market',
    x: 56.5,
    y: 31.2,
    hint: 'Lower level of Kabuki Market circular plaza; enter code 605185 on the shuttered garage keypad.'
  },
  {
    id: 'pin-blade-runner',
    targetId: 'ee-blade-runner',
    targetType: 'easter-egg',
    label: 'Blade Runner Rooftop',
    category: 'Easter Egg',
    district: 'Vista del Rey (Heywood)',
    fastTravel: 'Congress & MLK',
    x: 55.6,
    y: 63.8,
    hint: 'Enter the abandoned Advocet Hotel and ride the lobby elevator to the roof.'
  },
  {
    id: 'pin-edgerunners',
    targetId: 'ee-edgerunners',
    targetType: 'easter-egg',
    label: 'Edgerunners BD Wreath',
    category: 'Easter Egg',
    district: 'Arroyo (Santo Domingo)',
    fastTravel: 'Megabuilding H4',
    x: 66.2,
    y: 66.8,
    hint: 'Check the alley to the left of Megabuilding H4 under the green Edgerunners graffiti.'
  },
  {
    id: 'pin-mad-max',
    targetId: 'ee-mad-max',
    targetType: 'easter-egg',
    label: 'Mad Max War Rig',
    category: 'Easter Egg',
    district: 'Biotechnica Flats (Badlands)',
    fastTravel: 'Protein Farm',
    x: 35.8,
    y: 95.0,
    hint: 'Wrecked armored semi-truck along the southern dirt road east of the greenhouses.'
  },
  {
    id: 'pin-gta-train',
    targetId: 'ee-gta-san-andreas',
    targetType: 'easter-egg',
    label: 'GTA: San Andreas Train Tunnel',
    category: 'Easter Egg',
    district: 'Eastern Badlands',
    fastTravel: 'Solar Power Station',
    x: 92.2,
    y: 63.5,
    hint: 'Wrecked dirt bike and two bodies right outside the eastern railroad tunnel.'
  },
  {
    id: 'pin-t2-canal',
    targetId: 'ee-terminator-2',
    targetType: 'easter-egg',
    label: 'Terminator 2 Canal Crash',
    category: 'Easter Egg',
    district: 'Pacifica / Santo Domingo Border',
    fastTravel: 'West Wind Apartments',
    x: 57.8,
    y: 80.5,
    hint: 'Drop into the concrete storm-drain canal to find the crashed semi-truck and dirt bike.'
  },
  {
    id: 'pin-dark-souls',
    targetId: 'ee-dark-souls-bonfire',
    targetType: 'easter-egg',
    label: 'Dark Souls Bonfire (PL)',
    category: 'Easter Egg',
    district: 'Dogtown (Terra Cognita)',
    fastTravel: 'Terra Cognita',
    x: 43.8,
    y: 89.6,
    hint: 'Hidden alcove inside the ruined Terra Cognita exhibition hall; interact to ignite the sword bonfire.'
  },
  {
    id: 'pin-indy-fridge',
    targetId: 'ee-indiana-jones',
    targetType: 'easter-egg',
    label: 'Indiana Jones Fridge',
    category: 'Easter Egg',
    district: 'Badlands Landfill',
    fastTravel: 'Medeski Fuel Station',
    x: 87.8,
    y: 75.2,
    hint: 'Open vintage refrigerator with a fedora-wearing skeleton near the outer edge of the landfill.'
  }
];

fs.writeFileSync(
  PINS_PATH,
  JSON.stringify(
    {
      schemaVersion: 1,
      mapImage: 'night-city-2077.jpg',
      mapWidth: 3157,
      mapHeight: 3010,
      pins
    },
    null,
    2
  ),
  'utf8'
);

console.log(`Saved map-pins.json with ${pins.length} unmarked & Easter Egg coordinates.`);

// 2. Rewrite unclear / terse "How to get it" guides in items.json into crystal-clear numbered steps!
const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));

// Index pins by targetId so every mapped item automatically gets exact Fast Travel & Landmark steps
const pinByItemId = {};
for (const p of pins) {
  if (p.targetType === 'item') pinByItemId[p.targetId] = p;
}

let upgradedCount = 0;
for (const item of catalogue.items) {
  const lines = item.howToGet.split('\n');
  let summary = '';
  const details = [];
  const callouts = [];

  for (const l of lines) {
    const t = l.trim();
    if (!t || t === 'Detailed guide:') continue;
    if (t.startsWith('Quick summary:')) {
      summary = t.slice('Quick summary:'.length).trim();
    } else if (/^(Missable|Fallback|Requirement):/.test(t)) {
      callouts.push(t);
    } else {
      details.push(t.replace(/^-\s*/, ''));
    }
  }

  if (!summary && details.length > 0) {
    summary = details[0];
  }

  const steps = [];
  const pin = pinByItemId[item.id];

  // Add crystal-clear navigation header step when we have a map pin or quest
  if (pin) {
    steps.push(`1. Fast travel to ${pin.fastTravel} (${pin.district}) — or click "Show on Map" below to see the exact spot.`);
    steps.push(`2. Exact spot: ${pin.hint}`);
  } else if (item.quest) {
    steps.push(`1. Quest / Trigger: Start or progress "${item.quest}"${item.phantomLiberty ? ' (Phantom Liberty — Dogtown)' : ''}.`);
  } else if (item.phantomLiberty) {
    steps.push(`1. Area: Dogtown (Phantom Liberty expansion required).`);
  }

  // Turn remaining detail lines into clean, numbered non-redundant steps
  for (const d of details) {
    const normD = d.toLowerCase();
    // Skip if almost identical to summary or pin hint
    if (pin && normD === pin.hint.toLowerCase()) continue;
    if (d.length < 6) continue;
    // Clean leading "QuestName - " into clear readable sentence
    const cleaned = d.replace(/^([^-\n]{3,40})\s+-\s+/, '$1: ');
    steps.push(`${steps.length + 1}. ${cleaned}`);
  }

  // If still fewer than 2 steps, ensure the original summary is clearly expanded as Step 1/2
  if (steps.length === 0 && summary) {
    steps.push(`1. ${summary}`);
  } else if (steps.length === 1 && summary && !steps[0].toLowerCase().includes(summary.toLowerCase().slice(0, 20))) {
    steps.push(`2. ${summary}`);
  }

  const rebuilt = [
    `Quick summary: ${summary}`,
    '',
    'Detailed guide:',
    ...steps,
    ...(callouts.length > 0 ? ['', ...callouts] : [])
  ].join('\n');

  item.howToGet = rebuilt;
  upgradedCount++;
}

fs.writeFileSync(ITEMS_PATH, JSON.stringify(catalogue, null, 2), 'utf8');
console.log(`Rewrote ${upgradedCount} item guides into structured numbered steps.`);
