import fs from 'node:fs';
import path from 'node:path';

const SOURCE_MD = process.argv[2] || 'C:\\Users\\geass\\Downloads\\Cyberpunk 2077 Collectibles Checklist.md';
const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const PICTURES_DIR = path.join(DATA_DIR, 'pictures');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(PICTURES_DIR, { recursive: true });

const raw = fs.readFileSync(SOURCE_MD, 'utf8');
fs.writeFileSync(path.join(DATA_DIR, 'source-checklist.md'), raw, 'utf8');

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/['"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Explicit quest & requirement maps strictly derived from the Markdown text itself.
// Anything not explicitly stated in the checklist is left blank ("").
const QUEST_MAP = {
  'Ambition': 'Prototype in the Scraper / Go Your Own Way',
  'Apparition': 'War Pigs',
  'Chaos': 'The Pickup',
  'Cheetah': 'No Easy Way Out',
  'Crimestopper': 'Heaviest of Hearts',
  'Death and Taxes': 'Ex-Factor',
  'Genjiroh': 'Play It Safe',
  'Her Majesty': 'Get It Together',
  'Kappa x-MOD2': 'Spy in the Jungle',
  'Kongou': 'The Heist',
  'La Chingona Dorada': 'Heroes',
  'Lexington x-MOD2': 'Shoot to Thrill',
  'Malorian Arms 3516': "Chippin' In",
  'Ogou': 'Treating Symptoms',
  'Pariah': 'The Killing Moon',
  'Plan B': 'Playing for Time',
  'Pride': 'Rogue ending',
  'Riskit': 'Shot by Both Sides',
  'Amnesty': 'Aldecaldos ending',
  'Archangel': 'A Like Supreme',
  'Bald Eagle': 'Firestarter',
  'Coronation': 'Clampdown',
  'Crash': 'Following the River',
  'Doom Doom': 'The Pickup / Second Conflict',
  'Gris-Gris': 'Treating Symptoms / The Damned',
  'Mancinella': 'Run This Town',
  "Ol' Reliable": 'Shot by Both Sides',
  'Rosco': 'Waiting for Dodger',
  'Erebus': 'Somewhat Damaged',
  'Pizdets': 'Spy in the Jungle',
  'Problem Solver': 'Riders on the Storm',
  'Carmen': 'Balls to the Wall',
  'Divided We Stand': 'Stadium Love',
  'Hercules 3AX': 'Roads to Redemption',
  'Hypercritical': 'Concrete Cage Trap',
  'Prejudice': 'Rogue ending',
  'Umbra x-MOD2': 'Lucretia My Reflection',
  'Widow Maker': 'Ghost Town / Queen of the Highway',
  'Wild Dog': 'Firestarter',
  'Mox': 'Pyramid Song',
  'Borzaya': 'Lucretia My Reflection',
  'NDI Osprey': 'Birds with Broken Wings',
  "O'Five": 'Beat on the Brat: Arroyo',
  'Overwatch': 'Riders on the Storm',
  'Rasetsu': 'You Know My Name',
  'Cocktail Stick': 'Automatic Love',
  'Errata': 'Disasterpiece',
  'Jinchu-maru': 'Play It Safe',
  'Satori': 'The Heist',
  'Scalpel': 'Big in Japan',
  'Sihil': 'Clampdown',
  'Tsumetogi': 'Pisces',
  'Volkodav': 'Waiting for Dodger',
  "Butcher's Cleaver": "M'ap Tann Pelen",
  'Nehan': 'The Heist',
  "Ozob's Nose": 'Send in the Clowns',
  'Stinger': "I'll Fly Away",
  'Baby Boomer': 'Dazed and Confused',
  "Caretaker's Spade": 'Final mission',
  'Cottonmouth': 'The Space in Between',
  'Crowbar': 'Somewhat Damaged',
  'Gold-Plated Baseball Bat': 'Second Conflict',
  "Sasquatch's Hammer": 'I Walk the Line',
  'Sir John Phallustiff': 'Venus in Furs',
  'Tinker Bell': 'The Hunt',
  'Galena "Rattler"': "These Boots Are Made for Walkin'",
  'Delamain taxi': "Epistrophy / Don't Lose Your Mind",
  'Alvarado "Vato"': 'Beat on the Brat: The Glen',
  'Caliburn "Murkmobile"': 'Ghost Town',
  'Turbo-R V-Tech': "Life's Work / Sex on Wheels",
  'Porsche 911': "Chippin' In",
  'Quartz "Bandit"': 'Ghost Town',
  'Type-66 "Cthulhu"': 'The Beast in Me',
  'Type-66 "Hoon"': "I'm in Love with My Car",
  'Sport R-7 "Charon"': 'Moving Heat',
  'Caliburn "Mordred"': 'Freedom',
  'Semimaru': 'Motorbreath',
  'Mackinaw "Beast"': 'The Beast in Me',
  'Arch "Malina Mobile"': 'Dazed and Confused',
  "Scorpion's Apollo": 'Life During Wartime',
  'Herrera Outlaw "Weiler"': 'Baby Let Me Take You',
  'Iguana': 'The Heist',
  'Samurai jacket (replica)': "Chippin' In",
  'Aviators': "Chippin' In",
  'Tank top': 'Tapeworm',
  'Pants': 'Psychofan',
  'Shoes': 'Family Heirloom',
  "King's outfit": 'Clampdown'
};

// Strictly explicit level, Street Cred, or Body requirements mentioned in the checklist.
const REQUIREMENT_MAP = {
  'Catahoula': 'Level 41+',
  'Kappa x-MOD2': 'Body 10',
  'Chesapeake': 'Level 41+',
  'MA70 HB x-MOD2': 'Body 10',
  'Crowbar': 'Body 20',
  'Caliburn "Murkmobile"': 'Street Cred 40'
};

const lines = raw.split(/\r?\n/);

let section = '';
let subSection = '';
let inMissable = false;
let inSources = false;

const missableQuests = [];
const missableLookup = new Map(); // normalized item name -> { quest, note }
const missableNotes = [];

const items = [];
let orderCounter = 0;

// Track Trauma Team uniform numbered steps
let collectingTraumaSteps = false;
let traumaSteps = [];

function normalizeCategory(h2) {
  if (
    h2 === 'Pistols and revolvers' ||
    h2 === 'SMGs, rifles and LMGs' ||
    h2 === 'Shotguns and sniper rifles' ||
    h2 === 'Blades, throwables and blunt weapons'
  ) {
    return 'Weapons';
  }
  if (h2 === 'Free vehicles') return 'Vehicles';
  if (h2 === 'Pets') return 'Pets';
  if (h2 === 'Clothes and outfits') return 'Clothes';
  return '';
}

function flushTraumaUniform() {
  if (collectingTraumaSteps && traumaSteps.length > 0) {
    orderCounter += 1;
    items.push({
      id: 'trauma-team-uniform',
      name: 'Trauma Team uniform',
      category: 'Clothes',
      subType: 'Trauma Team uniform',
      howToGet: traumaSteps.join('\n'),
      quest: '',
      requirement: '',
      missable: false,
      missableQuest: '',
      missableNote: '',
      phantomLiberty: false,
      order: orderCounter
    });
    collectingTraumaSteps = false;
    traumaSteps = [];
  }
}

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();

  if (line.startsWith('## ')) {
    flushTraumaUniform();
    section = line.slice(3).trim();
    subSection = '';
    inMissable = section.toLowerCase().startsWith('missable items');
    inSources = section.toLowerCase() === 'sources';
    continue;
  }

  if (line.startsWith('### ')) {
    flushTraumaUniform();
    subSection = line.slice(4).trim();
    if (subSection === 'Trauma Team uniform') {
      collectingTraumaSteps = true;
      traumaSteps = [];
    }
    continue;
  }

  if (inSources) continue;

  if (inMissable) {
    if (line.startsWith('- [ ] ')) {
      const m = line.match(/^- \[ \] \*\*(.+?):\*\*\s*(.+)$/);
      if (m) {
        const questName = m[1].trim();
        let rest = m[2].trim();
        let note = '';
        const parenMatch = rest.match(/\(([^)]+)\)\s*$/);
        if (parenMatch) {
          note = parenMatch[1].trim();
          rest = rest.slice(0, parenMatch.index).trim();
        }
        const itemNames = rest.split(',').map((s) => s.trim()).filter(Boolean);
        missableQuests.push({
          quest: questName,
          note,
          items: itemNames
        });
        for (const nm of itemNames) {
          const key = nm.toLowerCase() === 'iguana egg' ? 'iguana' : nm.toLowerCase();
          missableLookup.set(key, { quest: questName, note });
        }
      }
    } else if (line.length > 0 && !line.startsWith('#')) {
      missableNotes.push(line);
    }
    continue;
  }

  if (collectingTraumaSteps) {
    if (/^\d+\.\s+/.test(line)) {
      traumaSteps.push(line);
    }
    continue;
  }

  const category = normalizeCategory(section);
  if (!category) continue;

  if (line.startsWith('- [ ] ')) {
    // Formats:
    // - [ ] **Name** (PL): description
    // - [ ] **Name:** description
    // - [ ] **Name** (this one is the car): description
    const match = line.match(/^- \[ \] \*\*(.+?)\*\*(.*)$/);
    if (!match) {
      console.warn('Unmatched checklist line:', line);
      continue;
    }
    let rawName = match[1].trim();
    let rest = match[2].trim();

    if (rawName.endsWith(':')) {
      rawName = rawName.slice(0, -1).trim();
    }

    let phantomLiberty = false;
    if (rest.startsWith('(PL)')) {
      phantomLiberty = true;
      rest = rest.slice(4).trim();
    }

    let extraPrefix = '';
    const extraParen = rest.match(/^(\([^)]+\)):\s*(.*)$/);
    if (extraParen) {
      extraPrefix = extraParen[1].trim() + ' — ';
      rest = extraParen[2].trim();
    } else if (rest.startsWith(':')) {
      rest = rest.slice(1).trim();
    }

    const howToGet = (extraPrefix + rest).trim();
    const missInfo = missableLookup.get(rawName.toLowerCase());

    orderCounter += 1;
    let id = slugify(rawName);
    if (items.some((it) => it.id === id)) {
      id = `${id}-${orderCounter}`;
    }

    items.push({
      id,
      name: rawName,
      category,
      subType: subSection,
      howToGet,
      quest: QUEST_MAP[rawName] || (missInfo ? missInfo.quest : ''),
      requirement: REQUIREMENT_MAP[rawName] || '',
      missable: Boolean(missInfo),
      missableQuest: missInfo ? missInfo.quest : '',
      missableNote: missInfo ? missInfo.note : '',
      phantomLiberty,
      order: orderCounter
    });
  }
}

flushTraumaUniform();

// Verify every missable item in the missable section matched an item in `items`
const missableQuestOrder = missableQuests.map((mq) => ({
  quest: mq.quest,
  note: mq.note,
  itemIds: mq.items.map((nm) => {
    const key = nm.toLowerCase() === 'iguana egg' ? 'iguana' : nm.toLowerCase();
    const found = items.find((it) => it.name.toLowerCase() === key);
    if (!found) {
      throw new Error(`Missable item not found in main list: ${nm}`);
    }
    return found.id;
  })
}));

const catalogue = {
  schemaVersion: 1,
  title: 'Cyberpunk 2077 Collectibles Checklist',
  sourceMeta: 'Dec 3, 2026 · @Ravitha',
  missableNotes,
  missableQuestOrder,
  items
};

fs.writeFileSync(path.join(DATA_DIR, 'items.json'), JSON.stringify(catalogue, null, 2), 'utf8');

const userStatePath = path.join(DATA_DIR, 'user-state.json');
if (!fs.existsSync(userStatePath)) {
  const initialUserState = {
    schemaVersion: 1,
    preferences: {
      theme: 'dark',
      spoilersHidden: false,
      viewMode: 'grid'
    },
    entries: {}
  };
  fs.writeFileSync(userStatePath, JSON.stringify(initialUserState, null, 2), 'utf8');
}

const byCat = {};
for (const it of items) {
  byCat[it.category] = (byCat[it.category] || 0) + 1;
}
console.log(`Imported ${items.length} items successfully.`);
console.log('By category:', byCat);
console.log('Missable quests:', missableQuestOrder.length, 'Missable items:', items.filter((i) => i.missable).length);
console.log('Phantom Liberty items:', items.filter((i) => i.phantomLiberty).length);
