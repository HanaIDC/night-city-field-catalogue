import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const MISSIONS_PATH = path.join(DATA_DIR, 'missions.json');
const CYBERWARE_PATH = path.join(DATA_DIR, 'cyberware.json');

// 1. Tag official V's Apartment Stash Wall Iconic Weapons (30 slots in 2.0/2.1+)
const STASH_WALL_IDS = new Set([
  // Left wall (story/companion/quest iconics)
  'malorian-arms-3516',
  'satori',
  'nehan',
  'plan-b',
  'mox',
  'overwatch',
  'archangel',
  'crash',
  'skippy',
  'la-chingona-dorada',
  'jinchu-maru',
  'errata',
  'butchers-cleaver',
  'byakko',
  'seraph',
  'bloody-maria',
  'headhunter',
  'blue-fang',
  'lexington-x-mod2',
  'sasquatchs-hammer',
  // Right wall (crafted NCPD / Smasher iconics)
  'ba-xing-chong',
  'comrades-hammer',
  'buzzsaw',
  'psalm-11-6',
  'sovereign',
  'the-headsman',
  'moron-labe',
  'yinglong',
  'breakthrough',
  'dying-night'
]);

const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));
let wallCount = 0;
for (const item of catalogue.items) {
  const onWall = STASH_WALL_IDS.has(item.id);
  item.stashWall = onWall;
  if (onWall) wallCount++;
}
fs.writeFileSync(ITEMS_PATH, JSON.stringify(catalogue, null, 2), 'utf8');
console.log(`Tagged ${wallCount} Stash Wall weapons in items.json.`);

// 2. Add 24 Tarot Cards + 17 Cyberpsycho Sightings into missions.json
const missionsDoc = JSON.parse(fs.readFileSync(MISSIONS_PATH, 'utf8'));
const baseMissions = missionsDoc.missions.filter(
  (m) => m.type !== 'Tarot' && m.type !== 'Cyberpsycho'
);

const TAROT_CARDS = [
  ['The Fool', 'Little China, Watson', 'Right outside V\'s Megabuilding H10 apartment door'],
  ['The Magician', 'Kabuki, Watson', 'Support pillar under the monorail near Lizzie\'s Bar'],
  ['The High Priestess', 'Vista del Rey, Heywood', 'Inside the abandoned building from Down on the Street'],
  ['The Empress', 'Watson', 'Entrance alley right outside the Afterlife bar'],
  ['The Emperor', 'Arasaka Waterfront, Watson', 'Wall next to the main entrance of Konpeki Plaza'],
  ['The Hierophant', 'Japantown, Westbrook', 'Wall beside the small alley near the river docks'],
  ['The Lovers', 'North Oak, Westbrook', 'Back of the Silver Pixel Cloud drive-in movie screen'],
  ['The Chariot', 'Little China, Watson', 'Wall across from Tom\'s Diner'],
  ['Strength', 'Rancho Coronado, Santo Domingo', 'Side of the abandoned water tower / building near the factory'],
  ['The Hermit', 'Pacifica (Coastview)', 'Wall of the abandoned chapel near the Voodoo Boys turf'],
  ['Wheel of Fortune', 'Badlands (Red Peaks)', 'Side of the Sunset Motel sign/wall'],
  ['Justice', 'Santo Domingo (Arroyo)', 'Rear wall of the electric power plant behind the giant tanks'],
  ['The Hanged Man', 'Badlands (Oil Fields)', 'Water tower in the northern Oil Fields'],
  ['Death', 'The Glen, Heywood', 'Outer wall right beside Embers'],
  ['Temperance', 'North Oak, Westbrook', 'Stone wall inside the Columbarium'],
  ['The Devil', 'Badlands (North Oak border)', 'Underneath the highway overpass / dam access wall'],
  ['The Tower', 'Corpo Plaza, City Center', 'Inside Arasaka Tower Memorial Park ruins'],
  ['The Star', 'Badlands (Southern Desert)', 'Solar power tower / radio array in the southern Badlands'],
  ['The Moon', 'North Oak, Westbrook', 'Outer perimeter wall of the Arasaka Estate'],
  ['The Sun', 'Little China, Watson', 'Overpass pillar near Megabuilding H10 / Misty\'s Esoterica'],
  ['King of Wands (PL)', 'Dogtown (Pacifica)', 'Ruined wall near the Dogtown stadium entrance / Longshore Stacks', true],
  ['King of Pentacles (PL)', 'Dogtown (Pacifica)', 'Inside Kress Street hideout building wall', true],
  ['King of Swords (PL)', 'Dogtown (Pacifica)', 'Near the crashed Space Force One / Terra Cognita area', true],
  ['King of Cups (PL)', 'Dogtown (Pacifica)', 'Wall near the Luxor High Wellness Spa / Golden Pacific', true]
];

const CYBERPSYCHOS = [
  ['Cyberpsycho Sighting: Ticket to the Major Leagues', 'Little China, Watson', 'Alleyway shootout — Alec Johnson'],
  ['Cyberpsycho Sighting: Bloody Ritual', 'Northside, Watson', 'After 8:00 PM only — Zaria Hughes (Maelstrom ritual tub)'],
  ['Cyberpsycho Sighting: Where the Bodies Hit the Floor', 'Northside, Watson', 'Back alley behind the warehouse — Ellis Carter'],
  ['Cyberpsycho Sighting: Six Feet Under', 'Little China, Watson', 'Railroad tracks yard — Lely Hein'],
  ['Cyberpsycho Sighting: Lt. Mower', 'Kabuki, Watson', 'Flooded courtyard — Matt Liaw / Lt. Mower (use EMP/electrical)'],
  ['Cyberpsycho Sighting: Phantom of Night City', 'Downtown, City Center', 'Alleyway plaza — Norio Akuhara (fast katana user)'],
  ['Cyberpsycho Sighting: Demons of War', 'Kabuki, Watson', 'Unfinished highway overpass — Matt Liaw (sniper + mines)'],
  ['Cyberpsycho Sighting: On Deaf Ears', 'Downtown, City Center', 'Underground parking garage — Cedric Muller'],
  ['Cyberpsycho Sighting: Seaside Cafe', 'Wellsprings, Heywood', 'Pier / boardwalk cafe — Dao Hyunh'],
  ['Cyberpsycho Sighting: Letter of the Law', 'Wellsprings, Heywood', 'Barricaded garage with mines/turrets — Gaston Phillips'],
  ['Cyberpsycho Sighting: Lex Talionis', 'Coastview, Pacifica', 'Garage full of drones & mechs — Ben Debaillon'],
  ['Cyberpsycho Sighting: Smoke on the Water', 'Coastview, Pacifica', 'Long pier next to the van — Diego Ramirez'],
  ['Cyberpsycho Sighting: Discount Doc', 'Rancho Coronado, Santo Domingo', 'Junkyard garage — Chase Coley (heavy exo-suit)'],
  ['Cyberpsycho Sighting: Under the Bridge', 'Arroyo, Santo Domingo', 'Industrial underpass — Tamara Cosby'],
  ['Cyberpsycho Sighting: House on a Hill', 'Badlands (Eastern)', 'Fenced farmhouse with mines — Russell Greene'],
  ['Cyberpsycho Sighting: Second Chances', 'Badlands (Eastern)', 'Desert ambush — Zion Wylde (sniper)'],
  ['Cyberpsycho Sighting: The Wasteland', 'Badlands (Southern)', 'Crashed Militech convoy — Euralio Alma (heavy mech suit)']
];

let order = baseMissions.length;
for (const [name, location, objective, isPL] of TAROT_CARDS) {
  order += 1;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  baseMissions.push({
    id: `tarot-${slug}`,
    name,
    type: 'Tarot',
    group: isPL ? 'Phantom Liberty — King Cards (4)' : 'Night City — Major Arcana (20)',
    location,
    objective,
    phantomLiberty: Boolean(isPL),
    order
  });
}

for (const [name, location, objective] of CYBERPSYCHOS) {
  order += 1;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  baseMissions.push({
    id: `psycho-${slug}`,
    name,
    type: 'Cyberpsycho',
    group: 'Regina Jones — 17 Cyberpsycho Sightings',
    location,
    objective,
    phantomLiberty: false,
    order
  });
}

missionsDoc.missions = baseMissions;
fs.writeFileSync(MISSIONS_PATH, JSON.stringify(missionsDoc, null, 2), 'utf8');
console.log(
  `Updated missions.json: ${baseMissions.length} total (added 24 Tarot Cards + 17 Cyberpsychos).`
);

// 3. Build data/cyberware.json — Cyberpunk 2077 2.0/2.1+ Chrome Hub
const cyberware = [
  // OPERATING SYSTEMS
  {
    id: 'cw-militech-apogee',
    name: 'Militech "Apogee" Sandevistan',
    slot: 'Operating System',
    subType: 'Sandevistan',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: false,
    capacity: 44,
    ram: 0,
    effect: 'Slows time by 85% for 6s. +10% headshot damage, +10% crit chance, +15% crit damage. Neutralizing an enemy extends duration by +10% and restores +22% stamina. Can toggle on/off at any charge.',
    whereToGet: 'Buy from any Ripperdoc starting at Level 40 (or loot from high-level chests).'
  },
  {
    id: 'cw-militech-falcon',
    name: 'Militech "Falcon" Sandevistan',
    slot: 'Operating System',
    subType: 'Sandevistan',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: false,
    capacity: 39,
    ram: 0,
    effect: 'Slows time by 70% for 9s. +15% damage, +10% crit chance. Neutralizing an enemy extends duration by +9% and restores +5% health.',
    whereToGet: 'Buy from any Ripperdoc starting at Level 30.'
  },
  {
    id: 'cw-netwatch-netdriver',
    name: 'NetWatch Netdriver Mk.1',
    slot: 'Operating System',
    subType: 'Cyberdeck',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 25,
    ram: 13,
    effect: 'Top-tier stealth/camera Cyberdeck. -50% RAM cost for Control/Covert/Vehicle quickhacks through cameras, +30% quickhack damage through cameras, +15% quickhack duration.',
    whereToGet: 'Buy from any Ripperdoc (Tier 5 at Level 40+).'
  },
  {
    id: 'cw-tetratronic-rippler',
    name: 'Tetratronic Rippler Mk.5',
    slot: 'Operating System',
    subType: 'Cyberdeck',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 16,
    ram: 20,
    effect: 'Highest base RAM Cyberdeck (+20 RAM at Tier 5++). +40% Combat quickhack damage when queued after a non-Combat quickhack; auto-uploads Reboot Optics & Weapon Glitch on Overclock.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-militech-canto',
    name: 'Militech Canto Mk.6',
    slot: 'Operating System',
    subType: 'Cyberdeck',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 33,
    ram: 10,
    effect: 'Houses a rogue Blackwall AI with the unique Blackwall Gateway quickhack (spreads lethal Blackwall corruption across enemies). Only 4 quickhack slots.',
    whereToGet: 'Phantom Liberty Reed route: loot the behavioral imprint + crafting spec in "Somewhat Damaged" (mutually exclusive with Erebus).'
  },
  {
    id: 'cw-militech-berserk',
    name: 'Militech Berserk',
    slot: 'Operating System',
    subType: 'Berserk',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: false,
    capacity: 35,
    ram: 0,
    effect: 'Invulnerability during Berserk (HP cannot drop below 25%), melee-only, +30% melee attack speed, +100% stamina regen, and massive Superhero Landing shockwaves.',
    whereToGet: 'Buy from any Ripperdoc at Level 30+.'
  },
  {
    id: 'cw-chrome-compressor',
    name: 'Chrome Compressor',
    slot: 'Operating System',
    subType: 'Capacity Booster',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 0,
    ram: 0,
    effect: 'Replaces Cyberdeck/Sandevistan/Berserk to grant +40 to +70 maximum Cyberware Capacity (at Tier 5++), letting you stack heavy iconic chrome across every other slot.',
    whereToGet: 'Buy from Dogtown Ripperdocs (Phantom Liberty).'
  },
  // FRONTAL CORTEX
  {
    id: 'cw-ex-disk',
    name: 'EX-Disk',
    slot: 'Frontal Cortex',
    subType: 'RAM',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 10,
    ram: 6,
    effect: 'Increases Max RAM by +6 (Tier 5) and boosts quickhack upload speed by +35%. Essential for netrunner builds.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-ram-upgrade',
    name: 'RAM Upgrade',
    slot: 'Frontal Cortex',
    subType: 'RAM',
    rarity: 'Epic',
    iconic: false,
    phantomLiberty: false,
    capacity: 8,
    ram: 2,
    effect: 'Increases Max RAM by +2 and passive RAM recovery rate by +0.25 units/sec.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-cox-2-cybersomatic',
    name: 'COX-2 Cybersomatic Optimizer',
    slot: 'Frontal Cortex',
    subType: 'Quickhack Crit',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 50,
    ram: -4,
    effect: 'Grants 100% Critical Hit chance with all Combat Quickhacks (huge damage spike), at the cost of -4 Max RAM and 50 Cyberware Capacity.',
    whereToGet: 'Buy from Dogtown Ripperdocs (Phantom Liberty).'
  },
  {
    id: 'cw-axolotl',
    name: 'Axolotl',
    slot: 'Frontal Cortex',
    subType: 'Cooldown',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 48,
    ram: 0,
    effect: 'Instantly reduces cooldown of ALL active cyberware (including Sandevistan, Optical Camo, Blood Pump) by -7.5% every time you neutralize an enemy.',
    whereToGet: 'Reward for completing all 23 of Regina Jones\'s gigs in Watson, or buy from Dogtown Ripperdocs.'
  },
  {
    id: 'cw-quantum-tuner',
    name: 'Quantum Tuner',
    slot: 'Frontal Cortex',
    subType: 'Cooldown',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 45,
    ram: 0,
    effect: 'Whenever another cyberware finishes its duration, Quantum Tuner immediately restores its cooldown (up to 50s stored charge) + passive -15% cooldown reduction.',
    whereToGet: 'Phantom Liberty Songbird route reward ("From Her to Eternity" after sending Songbird to the moon).'
  },
  // ARMS
  {
    id: 'cw-mantis-blades',
    name: 'Thermal / Electric / Toxic Mantis Blades',
    slot: 'Arms',
    subType: 'Melee Cyberware',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 8,
    ram: 0,
    effect: 'Arm-mounted blades with fast leap attacks and Relic Jailbreak dismemberment finishers.',
    whereToGet: 'Buy from any Ripperdoc (MaxTac Mantis Blades drop from Melissa Rory or Reed route).'
  },
  {
    id: 'cw-gorilla-arms',
    name: 'Gorilla Arms',
    slot: 'Arms',
    subType: 'Melee Cyberware',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 8,
    ram: 0,
    effect: 'Heavy blunt cyberarms that also grant +6 to Body Attribute checks (doors, turrets, Beat on the Brat fights) at Tier 5.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-monowire',
    name: 'Monowire',
    slot: 'Arms',
    subType: 'Netrunner Melee',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 8,
    ram: 0,
    effect: 'Long-range whip that restores RAM on hit and uploads a slotted Control Quickhack on strong attacks (with Phantom Liberty Relic perk).',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-projectile-launch',
    name: 'Projectile Launch System',
    slot: 'Arms',
    subType: 'Explosive',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 8,
    ram: 0,
    effect: 'Wrist-mounted rocket launcher (Thermal/Electrical/Chemical/Physical). With Relic Jailbreak, fires a 5-rocket burst.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  // SKELETON
  {
    id: 'cw-epimorphic-skeleton',
    name: 'Epimorphic Skeleton',
    slot: 'Skeleton',
    subType: 'Armor & Health',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 40,
    ram: 0,
    effect: 'Massive +116 Armor and +10% Max Health at Tier 5.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-rara-avis',
    name: 'Rara Avis',
    slot: 'Skeleton',
    subType: 'Armor',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 40,
    ram: 0,
    effect: 'Boosts total Armor by +40% (multiplicative across all armor chrome).',
    whereToGet: 'Buy from Dogtown Ripperdocs (Phantom Liberty).'
  },
  {
    id: 'cw-ram-recoup',
    name: 'RAM Recoup',
    slot: 'Skeleton',
    subType: 'RAM',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 14,
    ram: 2,
    effect: '+2 Max RAM and restores RAM equal to 28% of damage taken.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-bionic-joints',
    name: 'Bionic Joints',
    slot: 'Skeleton',
    subType: 'Armor',
    rarity: 'Epic',
    iconic: false,
    phantomLiberty: false,
    capacity: 8,
    ram: 0,
    effect: 'Low-capacity armor booster (+65 Armor at Tier 5 for only 8 capacity).',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  // HANDS
  {
    id: 'cw-smart-link',
    name: 'Smart Link',
    slot: 'Hands',
    subType: 'Smart Weapons',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 4,
    ram: 2,
    effect: 'Enables Smart Weapon target tracking, +2 Max RAM, and +15% Smart Weapon target-lock speed.',
    whereToGet: 'Buy from any Ripperdoc (free Tyger Claws tattoo version from Wakako after The Gig).'
  },
  {
    id: 'cw-ballistic-coprocessor',
    name: 'Ballistic Coprocessor',
    slot: 'Hands',
    subType: 'Power Weapons',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 2,
    ram: 0,
    effect: 'Shows Power Weapon ricochet trajectories and increases ricochet damage by +35%.',
    whereToGet: 'Free from Viktor Vektor in Act 1 ("The Ripperdoc") or any Ripperdoc.'
  },
  {
    id: 'cw-immovable-force',
    name: 'Immovable Force',
    slot: 'Hands',
    subType: 'Recoil & Handling',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 35,
    ram: 0,
    effect: '-35% recoil, -25% bullet spread, and automatically activates ranged weapon perks that normally require cover.',
    whereToGet: 'Buy from Dogtown Ripperdocs (Phantom Liberty).'
  },
  // NERVOUS SYSTEM
  {
    id: 'cw-kerenzikov',
    name: 'Kerenzikov',
    slot: 'Nervous System',
    subType: 'Slow Motion',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 12,
    ram: 0,
    effect: 'Slows time by 60% for 3.75s when aiming and shooting while sliding, dodging, or dashing (6s cooldown).',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-synaptic-accelerator',
    name: 'Synaptic Accelerator',
    slot: 'Nervous System',
    subType: 'Stealth',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 5,
    ram: 0,
    effect: 'Automatically slows time by 50% for 4.5s whenever an enemy detection meter reaches 50%.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-deep-field-visual',
    name: 'Deep-Field Visual Interface',
    slot: 'Nervous System',
    subType: 'Crit Chance',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 40,
    ram: 0,
    effect: 'Increases Critical Chance the farther you are from the target (up to +100% Crit Chance at 100m — huge for sniper builds).',
    whereToGet: 'Buy from Dogtown Ripperdocs (Phantom Liberty).'
  },
  // CIRCULATORY SYSTEM
  {
    id: 'cw-biomonitor',
    name: 'Biomonitor',
    slot: 'Circulatory System',
    subType: 'Auto-Heal',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 14,
    ram: 0,
    effect: 'Automatically uses your equipped Health Item when HP drops below 50% (+16% healing effectiveness).',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-blood-pump',
    name: 'Blood Pump',
    slot: 'Circulatory System',
    subType: 'Healing',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 15,
    ram: 0,
    effect: 'Activatable cyberware health item that restores instant HP + strong heal-over-time (replaces Bounce Back / MaxDoc; pairs with Biomonitor).',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-second-heart',
    name: 'Second Heart',
    slot: 'Circulatory System',
    subType: 'Revive',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 30,
    ram: 0,
    effect: 'Automatically restores +100% Health when HP reaches 0 (220s cooldown).',
    whereToGet: 'Buy from any Ripperdoc at Level 40+.'
  },
  {
    id: 'cw-isometric-stabilizer',
    name: 'Isometric Stabilizer',
    slot: 'Circulatory System',
    subType: 'Stamina',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 40,
    ram: 0,
    effect: '-20% Stamina cost for all attacks.',
    whereToGet: 'Buy from Dogtown Ripperdocs (Phantom Liberty).'
  },
  // INTEGUMENTARY SYSTEM
  {
    id: 'cw-optical-camo',
    name: 'Optical Camo',
    slot: 'Integumentary System',
    subType: 'Stealth',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 20,
    ram: 0,
    effect: 'Turns V nearly invisible for 7s, reducing enemy visibility by 90% (50s cooldown). Pairs with Relic Emergency Cloaking.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-chitin',
    name: 'Chitin',
    slot: 'Integumentary System',
    subType: 'Armor & Regen',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 52,
    ram: 0,
    effect: 'Highest single Armor piece in the game (+200 Armor at Tier 5++) plus massive Health Regeneration scaling with Body.',
    whereToGet: 'Buy from Dogtown Ripperdocs (Phantom Liberty).'
  },
  {
    id: 'cw-subdermal-armor',
    name: 'Subdermal Armor',
    slot: 'Integumentary System',
    subType: 'Armor',
    rarity: 'Epic',
    iconic: false,
    phantomLiberty: false,
    capacity: 5,
    ram: 0,
    effect: 'Ultra-efficient +47 Armor for only 5 Cyberware Capacity.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-painducer',
    name: 'Painducer',
    slot: 'Integumentary System',
    subType: 'Damage Mitigation',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 30,
    ram: 0,
    effect: 'Converts 30% of incoming damage into damage-over-time instead of burst damage, preventing one-shots on Very Hard.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  // FACE
  {
    id: 'cw-kiroshi-cockatrice',
    name: 'Kiroshi "The Cockatrice" Optics',
    slot: 'Face',
    subType: 'Optics',
    rarity: 'Legendary',
    iconic: true,
    phantomLiberty: true,
    capacity: 30,
    ram: 0,
    effect: 'Grants +35% Critical Hit Chance on all weapons (Tier 5++).',
    whereToGet: 'Buy from Dogtown Ripperdocs (Phantom Liberty).'
  },
  {
    id: 'cw-kiroshi-oracle',
    name: 'Kiroshi "The Oracle" Optics',
    slot: 'Face',
    subType: 'Optics',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 10,
    ram: 0,
    effect: 'Highlights enemies, cameras, turrets, mines, and loot containers through walls within 30m.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-kiroshi-stalker',
    name: 'Kiroshi "Stalker" Optics',
    slot: 'Face',
    subType: 'Optics',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 8,
    ram: 0,
    effect: 'Highlights enemies behind cover when aiming with Tech Weapons (ideal for shooting through walls).',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  // LEGS
  {
    id: 'cw-reinforced-tendons',
    name: 'Reinforced Tendons',
    slot: 'Legs',
    subType: 'Mobility',
    rarity: 'Epic',
    iconic: false,
    phantomLiberty: false,
    capacity: 8,
    ram: 0,
    effect: 'Enables Double Jump in mid-air. Essential for reaching rooftops, Heavy Hearts pyramid (Claw x-MOD2), and hidden loot.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-fortified-ankles',
    name: 'Fortified Ankles',
    slot: 'Legs',
    subType: 'Mobility & Armor',
    rarity: 'Epic',
    iconic: false,
    phantomLiberty: false,
    capacity: 6,
    ram: 0,
    effect: 'Hold Jump to charge a high vertical leap + bonus Armor (+58 Armor at Tier 5).',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-lynx-paws',
    name: 'Lynx Paws',
    slot: 'Legs',
    subType: 'Stealth',
    rarity: 'Epic',
    iconic: false,
    phantomLiberty: false,
    capacity: 5,
    ram: 0,
    effect: '-50% movement noise, +12% crouch-sprint speed, and -20% fall damage.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-jenkins-tendons',
    name: "Jenkins' Tendons",
    slot: 'Legs',
    subType: 'Speed',
    rarity: 'Epic',
    iconic: false,
    phantomLiberty: false,
    capacity: 6,
    ram: 0,
    effect: 'Boosts sprint speed by +30% at the start of a sprint (gradually tapering to +10%).',
    whereToGet: 'Buy from any Ripperdoc.'
  }
];

fs.writeFileSync(
  CYBERWARE_PATH,
  JSON.stringify({ schemaVersion: 1, title: 'Cyberpunk 2077 Chrome & Capacity Hub', items: cyberware }, null, 2),
  'utf8'
);
console.log(`Saved cyberware.json with ${cyberware.length} pieces of chrome across 10 slots.`);
