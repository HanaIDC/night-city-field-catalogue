import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const USER_STATE_PATH = path.join(DATA_DIR, 'user-state.json');

const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));
const existingNonShards = catalogue.items.filter((i) => i.category !== 'Capacity Shards');

let order = existingNonShards.length;
const capacityShards = [
  {
    id: 'shard-dog-eat-dog-garage',
    name: 'Dog Eat Dog — Parking Garage Shard (+4)',
    category: 'Capacity Shards',
    subType: 'Guaranteed (Phantom Liberty)',
    rarity: 'Epic',
    stashWall: false,
    quest: 'Dog Eat Dog',
    requirement: 'Level 25+ for Tier 4 (+4)',
    missable: true,
    missableQuest: 'Dog Eat Dog',
    missableNote: 'Loot the cache in the EBM Petrochem Stadium parking garage before leaving.',
    phantomLiberty: true,
    howToGet: [
      'Detailed guide:',
      '1. During the opening Phantom Liberty main job "Dog Eat Dog", follow Songbird\'s directions into the EBM Petrochem Stadium Parking Garage.',
      '2. Before exiting the parking garage section, search the hidden loot cache/container tucked along the garage side area.',
      '3. Grants a Tier 3 (+3 Capacity) or Tier 4 (+4 Capacity) Cyberware Capacity Shard. Reach Level 25+ before entering to guarantee the Tier 4 (+4) version.',
      '',
      'Missable: Create a manual save before starting Dog Eat Dog — you cannot return to this mission cache later.',
      'Requirement: Level 25+ for Tier 4 (+4).'
    ].join('\n')
  },
  {
    id: 'shard-psycho-killer-cache',
    name: 'Psycho Killer — Regina Reward Shard (+6)',
    category: 'Capacity Shards',
    subType: 'Guaranteed (Base Game)',
    rarity: 'Legendary',
    stashWall: false,
    quest: 'Psycho Killer',
    requirement: 'Level 25+ for Tier 5 (+6)',
    missable: false,
    phantomLiberty: false,
    howToGet: [
      'Detailed guide:',
      '1. Complete all 17 Cyberpsycho Sightings across Night City and the Badlands (tracked in the Missions -> Cyberpsychos tab).',
      '2. Visit Regina Jones in her office in Kabuki (Watson) to turn in the side job "Psycho Killer".',
      '3. Open the reward crate in Regina\'s office to collect a guaranteed Cyberware Capacity Shard (Tier 5 / +6 Capacity if you are Level 25+, otherwise Tier 4 / +4).',
      '',
      'Requirement: Level 25+ for Tier 5 (+6).'
    ].join('\n')
  },
  {
    id: 'shard-cyberjunkie-wesley-hunt',
    name: 'Cyberjunkie: Wesley Hunt (+2)',
    category: 'Capacity Shards',
    subType: 'Guaranteed (Dogtown Cyberjunkies)',
    rarity: 'Uncommon',
    stashWall: false,
    quest: '',
    requirement: '',
    missable: false,
    phantomLiberty: true,
    howToGet: [
      'Detailed guide:',
      '1. Fast travel to Terra Cognita in Dogtown (Phantom Liberty).',
      '2. Head to the Anatomicon exhibition area inside Terra Cognita and look for the unmarked Cyberjunkie mini-boss, Wesley Hunt (uses Sandevistan, Optical Camo, and a Katana).',
      '3. Defeat Wesley Hunt and loot the guaranteed Tier 2 Cyberware Capacity Shard (+2 permanent Cyberware Capacity) from his body.'
    ].join('\n')
  },
  {
    id: 'shard-cyberjunkie-jacob-bernard',
    name: 'Cyberjunkie: Jacob Bernard (+2)',
    category: 'Capacity Shards',
    subType: 'Guaranteed (Dogtown Cyberjunkies)',
    rarity: 'Uncommon',
    stashWall: false,
    quest: '',
    requirement: '',
    missable: false,
    phantomLiberty: true,
    howToGet: [
      'Detailed guide:',
      '1. Fast travel to Longshore Stacks in Dogtown (Phantom Liberty).',
      '2. Search near the outdoor basketball court in Longshore Stacks to find the unmarked Cyberjunkie mini-boss, Jacob Bernard (wields a Cut-o-Matic chainsaw with Sandevistan).',
      '3. Defeat Jacob Bernard and loot the guaranteed Tier 2 Cyberware Capacity Shard (+2 permanent Cyberware Capacity) from his body.'
    ].join('\n')
  },
  {
    id: 'shard-cyberjunkie-garry-bates',
    name: 'Cyberjunkie: Garry Bates (+2)',
    category: 'Capacity Shards',
    subType: 'Guaranteed (Dogtown Cyberjunkies)',
    rarity: 'Uncommon',
    stashWall: false,
    quest: '',
    requirement: '',
    missable: false,
    phantomLiberty: true,
    howToGet: [
      'Detailed guide:',
      '1. Fast travel to Golden Pacific in Dogtown (Phantom Liberty).',
      '2. Head to the Brave Atlas landmark area in Golden Pacific and locate the unmarked Cyberjunkie mini-boss, Garry Bates (uses a Nekomata sniper rifle and Sandevistan).',
      '3. Defeat Garry Bates and loot the guaranteed Tier 2 Cyberware Capacity Shard (+2 permanent Cyberware Capacity) from his body.'
    ].join('\n')
  },
  {
    id: 'shard-cyberjunkie-jacqueline-peele',
    name: 'Cyberjunkie: Jacqueline Peele (+2)',
    category: 'Capacity Shards',
    subType: 'Guaranteed (Dogtown Cyberjunkies)',
    rarity: 'Uncommon',
    stashWall: false,
    quest: '',
    requirement: '',
    missable: false,
    phantomLiberty: true,
    howToGet: [
      'Detailed guide:',
      '1. Fast travel to Kress Street or Heavy Hearts in Dogtown (Phantom Liberty).',
      '2. Walk into the alleyway directly west of the Black Sapphire skyscraper to find the unmarked Cyberjunkie mini-boss, Jacqueline Peele (uses Netrunning, Sandevistan, and a Ticon tech pistol).',
      '3. Defeat Jacqueline Peele and loot the guaranteed Tier 2 Cyberware Capacity Shard (+2 permanent Cyberware Capacity) from her body.'
    ].join('\n')
  },
  {
    id: 'shard-cyberjunkie-andrew-newman',
    name: 'Cyberjunkie: Andrew Newman (+2)',
    category: 'Capacity Shards',
    subType: 'Guaranteed (Dogtown Cyberjunkies)',
    rarity: 'Uncommon',
    stashWall: false,
    quest: '',
    requirement: '',
    missable: false,
    phantomLiberty: true,
    howToGet: [
      'Detailed guide:',
      '1. Fast travel to Luxor High Wellness Spa in Dogtown (Phantom Liberty).',
      '2. Explore the grounds around the Luxor High Wellness Spa to find the unmarked Cyberjunkie mini-boss, Andrew Newman (uses an Ashura smart sniper and Sandevistan).',
      '3. Defeat Andrew Newman and loot the guaranteed Tier 2 Cyberware Capacity Shard (+2 permanent Cyberware Capacity) from his body.'
    ].join('\n')
  },
  {
    id: 'shard-world-drops-t2',
    name: 'Night City Enemy Drops — Tier 2 Pool (7x +2 = +14)',
    category: 'Capacity Shards',
    subType: 'Random Enemy Drop Caps',
    rarity: 'Uncommon',
    stashWall: false,
    quest: '',
    requirement: 'Level 2+',
    missable: false,
    phantomLiberty: false,
    howToGet: [
      'Detailed guide:',
      '1. Randomly dropped by defeated enemies anywhere in Night City (NCPD hustles, gigs, gang patrols).',
      '2. Pool cap: You can loot up to 7 Tier 2 Capacity Shards (+2 each = +14 total) in the base game.',
      '3. Drop rate rule: Requires Level 2+ and can drop at most once per player level. Check all looted bodies so you don\'t leave a dropped shard behind!'
    ].join('\n')
  },
  {
    id: 'shard-world-drops-t3',
    name: 'Night City Enemy Drops — Tier 3 Pool (4x +3 = +12)',
    category: 'Capacity Shards',
    subType: 'Random Enemy Drop Caps',
    rarity: 'Rare',
    stashWall: false,
    quest: '',
    requirement: 'Level 9+',
    missable: false,
    phantomLiberty: false,
    howToGet: [
      'Detailed guide:',
      '1. Randomly dropped by defeated enemies across Night City.',
      '2. Pool cap: You can loot up to 4 Tier 3 Capacity Shards (+3 each = +12 total) in the base game.',
      '3. Drop rate rule: Requires Level 9+ and can drop at most once every 2 player levels.'
    ].join('\n')
  },
  {
    id: 'shard-world-drops-t4',
    name: 'Night City Enemy Drops — Tier 4 Pool (4x +4 = +16)',
    category: 'Capacity Shards',
    subType: 'Random Enemy Drop Caps',
    rarity: 'Epic',
    stashWall: false,
    quest: '',
    requirement: 'Level 17+',
    missable: false,
    phantomLiberty: false,
    howToGet: [
      'Detailed guide:',
      '1. Randomly dropped by defeated enemies across Night City.',
      '2. Pool cap: You can loot up to 4 Tier 4 Capacity Shards (+4 each = +16 total) in the base game.',
      '3. Drop rate rule: Requires Level 17+ and can drop at most once every 2 player levels.'
    ].join('\n')
  },
  {
    id: 'shard-world-drops-t5',
    name: 'Night City Enemy Drops — Tier 5 Pool (2x +6 = +12)',
    category: 'Capacity Shards',
    subType: 'Random Enemy Drop Caps',
    rarity: 'Legendary',
    stashWall: false,
    quest: '',
    requirement: 'Level 25+',
    missable: false,
    phantomLiberty: false,
    howToGet: [
      'Detailed guide:',
      '1. Randomly dropped by defeated enemies across Night City (higher chance on skull/elite enemies and Dogtown airdrops).',
      '2. Pool cap: You can loot up to 2 Tier 5 Capacity Shards (+6 each = +12 total) in the base game.',
      '3. Drop rate rule: Requires Level 25+ and can drop at most once every 3 player levels.'
    ].join('\n')
  }
];

for (const s of capacityShards) {
  order += 1;
  existingNonShards.push({ ...s, order });
}
catalogue.items = existingNonShards;
fs.writeFileSync(ITEMS_PATH, JSON.stringify(catalogue, null, 2), 'utf8');

// Link the official shard-capacity.png icon to all 11 shard entries in sharedPictures
const state = JSON.parse(fs.readFileSync(USER_STATE_PATH, 'utf8'));
if (!state.sharedPictures) state.sharedPictures = {};
for (const s of capacityShards) {
  state.sharedPictures[s.id] = 'shard-capacity.png';
}
fs.writeFileSync(USER_STATE_PATH, JSON.stringify(state, null, 2), 'utf8');

console.log(`Added ${capacityShards.length} Capacity Shards to Catalogue (total items: ${catalogue.items.length}).`);
