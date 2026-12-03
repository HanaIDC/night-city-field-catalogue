import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const RAW_PATH = path.join(DATA_DIR, '_side_minor_raw.json');
const MISSIONS_PATH = path.join(DATA_DIR, 'missions.json');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');

const raw = JSON.parse(fs.readFileSync(RAW_PATH, 'utf8'));
const missionsDoc = JSON.parse(fs.readFileSync(MISSIONS_PATH, 'utf8'));
const itemsDoc = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));

function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/['"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanWikiText(s) {
  return String(s || '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<\/?[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseMissionTables(wt, kind) {
  const results = [];
  let h2 = '';
  let h3 = '';
  const lines = wt.split(/\r?\n/);

  let inTable = false;
  let currentRowCells = [];
  let currentCell = '';

  const flushRow = () => {
    if (currentCell.trim()) {
      currentRowCells.push(currentCell.trim());
      currentCell = '';
    }
    if (currentRowCells.length === 0) return;

    const rawTitle = currentRowCells[0] || '';
    const title = cleanWikiText(rawTitle);
    if (!title || title.toLowerCase() === 'title') {
      currentRowCells = [];
      return;
    }

    const rawLoc = currentRowCells[1] || '';
    const locs = rawLoc
      .split(/\r?\n/)
      .map((l) => l.replace(/^\*+\s*/, '').trim())
      .map(cleanWikiText)
      .filter(Boolean);
    const location = locs.slice(0, 3).join(', ');

    const group = h3 ? `${h2} — ${h3}` : h2 || kind;
    const isPL =
      /phantom liberty|dogtown/i.test(h2) ||
      /phantom liberty|dogtown|mr\. hands/i.test(h3) ||
      /dogtown/i.test(location);

    results.push({
      id: `${slugify(kind)}-${slugify(title)}`,
      name: title,
      type: kind,
      group,
      location,
      phantomLiberty: isPL
    });
    currentRowCells = [];
  };

  for (const line of lines) {
    const m2 = line.match(/^==\s*([^=]+?)\s*==\s*$/);
    if (m2) {
      if (inTable) {
        flushRow();
        inTable = false;
      }
      h2 = cleanWikiText(m2[1]);
      h3 = '';
      continue;
    }
    const m3 = line.match(/^===\s*([^=]+?)\s*===\s*$/);
    if (m3) {
      if (inTable) {
        flushRow();
        inTable = false;
      }
      h3 = cleanWikiText(m3[1]);
      continue;
    }
    if (/^(See also|Notes|References|Gallery|Trivia)$/i.test(h2)) {
      continue;
    }

    if (line.trim().startsWith('{|')) {
      inTable = true;
      currentRowCells = [];
      currentCell = '';
      continue;
    }
    if (inTable && line.trim().startsWith('|}')) {
      flushRow();
      inTable = false;
      continue;
    }
    if (!inTable) continue;

    const trimmed = line.trim();
    if (trimmed.startsWith('!')) continue;
    if (trimmed.startsWith('|-')) {
      flushRow();
      continue;
    }
    if (trimmed.startsWith('|')) {
      if (currentCell.trim()) {
        currentRowCells.push(currentCell.trim());
      }
      const rest = trimmed.slice(1);
      if (rest.includes('||')) {
        const parts = rest.split('||').map((p) => p.trim());
        currentRowCells.push(...parts.slice(0, -1));
        currentCell = parts[parts.length - 1];
      } else {
        currentCell = rest;
      }
    } else {
      currentCell += '\n' + line;
    }
  }

  return results;
}

const parsedSide = parseMissionTables(raw.pages['Cyberpunk 2077 Side Jobs'] || '', 'Side Job');
const parsedMinor = parseMissionTables(raw.pages['Cyberpunk 2077 Minor Jobs'] || '', 'Minor Job');

// Ensure key Beat on the Brat, Zen Master, Brendan, and Update 2.0-2.5 hidden/minor jobs are all present
const MUST_HAVE_MINOR = [
  ['Imagine', 'Zen Master (4 Meditations)', 'Westbrook / North Oak', 'First meditation with the Zen Master (leads to Stairway to Heaven, Poem of the Atoms, Meetings Along the Edge)'],
  ['Stairway to Heaven', 'Zen Master (4 Meditations)', 'Watson / Northside', 'Second meditation with the Zen Master'],
  ['Poem of the Atoms', 'Zen Master (4 Meditations)', 'Santo Domingo / Rancho Coronado', 'Third meditation with the Zen Master'],
  ['Meetings Along the Edge', 'Zen Master (4 Meditations)', 'Badlands / Biotechnica Flats', 'Final meditation with the Zen Master (leaves behind Altar of the Elements)'],
  ['I Can See Clearly Now', 'Brendan (S.C.S.M. Vending Machine)', 'Westbrook / Japantown (Megabuilding H8)', 'Move the dumpster blocking Brendan (Body 4) to start his questline'],
  ['Spray Paint', 'Brendan (S.C.S.M. Vending Machine)', 'Westbrook / Japantown (Megabuilding H8)', 'Stop the vandal from spraying Brendan'],
  ['Coin Operated Boy', 'Brendan (S.C.S.M. Vending Machine)', 'Westbrook / Japantown (Megabuilding H8)', 'Final job in Brendan\'s storyline'],
  ['Beat on the Brat', 'Beat on the Brat (Boxing)', 'Night City (All Districts)', 'Main boxing questline from Coach Fred'],
  ['Beat on the Brat: Kabuki', 'Beat on the Brat (Boxing)', 'Kabuki, Watson', 'Defeat the twins (Esquerdo & Direito)'],
  ['Beat on the Brat: Arroyo', 'Beat on the Brat (Boxing)', 'Arroyo, Santo Domingo', 'Defeat Buck — use Body dialogue to make him bet the Iconic O\'Five sniper rifle!'],
  ['Beat on the Brat: The Glen', 'Beat on the Brat (Boxing)', 'The Glen, Heywood', 'Defeat Cesar — keep the car to claim Alvarado "Vato"'],
  ['Beat on the Brat: Rancho Coronado', 'Beat on the Brat (Boxing)', 'Rancho Coronado, Santo Domingo', 'Defeat Rhino'],
  ['Beat on the Brat: Pacifica', 'Beat on the Brat (Boxing)', 'Pacifica', 'Defeat Ozob Bozo (avoid hitting his nose if you want him alive)'],
  ['Beat on the Brat: The Champ', 'Beat on the Brat (Boxing)', 'Pacifica (GIM)', 'Final championship bout against Razor Hughes'],
  ['The Highwayman', 'Hidden / Secret Jobs', 'Santo Domingo / Watson', 'Unmarked secret quest leading to the locked garage (code 0214) for Arch "Itsumade"'],
  ['Murk Man Returns Again Once More Forever', 'Hidden / Secret Jobs', 'Badlands (Raffen Shiv Tunnel)', 'Unlocks after Ghost Town + Street Cred 40 — free Rayfield Caliburn "Murkmobile" (NOT missable!)'],
  ['Over the Edge', 'Hidden / Secret Jobs', 'Arroyo (Megabuilding H4)', 'Cyberpunk: Edgerunners tie-in job — rewards David\'s Jacket'],
  ["I'm in Love with My Car", 'Hidden / Secret Jobs', 'Northside, Watson', 'Enter the northern warehouse to find keys for Quadra Type-66 "Hoon"'],
  ['Freedom', 'Update 2.3 / 2.5 Jobs', 'Night City', 'Unlocks after progressing Claire\'s and Muamar\'s quests — rewards Caliburn "Mordred"'],
  ['Motorbreath', 'Update 2.3 / 2.5 Jobs', 'Night City', 'Unlocks after progressing River\'s and Claire\'s quests — rewards Yaiba Semimaru'],
  ['Clampdown', 'Update 2.3 / 2.5 Jobs', 'Night City', 'Rewards Coronation revolver, King\'s outfit, and unlocks Sihil & Ursine outfit via Ariadne'],
  ['Go Your Own Way', 'Phantom Liberty — Minor Jobs', 'Dogtown', 'Follow-up after letting Hasan go in Prototype in the Scraper — rewards Ambition', true],
  ['Addicted to Chaos', 'Phantom Liberty — Minor Jobs', 'Dogtown', 'Follow-up after sparing Rinder — open his stash with code 1975 for Dezerter', true],
  ['From Her to Eternity', 'Phantom Liberty — Minor Jobs', 'Dogtown / Badlands', 'Songbird route epilogue — rewards Iconic Quantum Tuner cyberware', true]
];

// Choice-locked & branch-dependent loot warnings per mission (normalized mission name -> warning text)
const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^gig:\s*/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const MISSION_CHOICE_WARNINGS = {
  'the pickup':
    'CHOICE-LOCKED LOOT: Kill Royce to loot Chaos (locks out Doom Doom). Keep Dum Dum alive & side with Maelstrom to loot Doom Doom later in Second Conflict (locks out Chaos). Side with Meredith Stout / use her credchip to unlock Venus in Furs (Sir John Phallustiff).',
  'the heist':
    'MISSABLE LOOT: Grab Kongou (nightstand), Nehan (Saburo\'s body), Satori (rooftop AV), and the Iguana Egg (terrarium) BEFORE jumping down to the ledge. Konpeki Plaza locks permanently afterward.',
  'heroes':
    'CHOICE-LOCKED LOOT: Send Jackie\'s body to his family (NOT Viktor) during The Heist so Heroes unlocks properly. Wait 24h after the funeral and return to the altar at El Coyote Cojo for La Chingona Dorada.',
  'ghost town':
    'CLARIFICATION: Caliburn "Murkmobile" is NOT missable here — it unlocks AFTER completing Ghost Town once you reach Street Cred 40. Choice: Help Panam kill Nash to loot Widow Maker; refusing to help Panam gives Quartz "Bandit" free from Dakota instead (still buyable later).',
  'with a little help from my friends':
    'WARNING — PERMANENT LOCKOUT: Do NOT tell Saul about Panam\'s Basilisk plan unless you specifically want the free red Shion "Coyote". Betraying Panam permanently locks out Queen of the Highway, I\'ll Fly Away (Stinger), and the Aldecaldos ending.',
  'ill fly away':
    'TIME-SENSITIVE MISSABLE: Complete Mitch\'s quest BEFORE Panam\'s Basilisk is ready in Queen of the Highway, or it vanishes permanently along with Stinger.',
  'chippin in':
    'CHOICE-LOCKED LOOT: Spare Jeremiah Grayson (or loot the access card from his body) to lower the shipping container and claim Johnny\'s Porsche 911. Always pick up Malorian Arms 3516 when Grayson drops it.',
  'beat on the brat arroyo':
    'CHOICE-LOCKED LOOT: Before starting the fight with Buck, choose the dialogue option that makes him bet his rifle (or taunt him after winning) to claim O\'Five.',
  'beat on the brat the glen':
    'CHOICE-LOCKED LOOT: After beating Cesar, choose to keep the car (you can still let him keep the money) to unlock Alvarado "Vato".',
  'the beast in me':
    'CHOICE-LOCKED LOOT: Convince Claire in the previous dialogue and at the crash site to SPARE Sampson. Keeping Sampson alive gives you Type-66 "Cthulhu" for free a few days later AND you still get Mackinaw "Beast".',
  'firestarter':
    'MAJOR ROUTE SPLIT (PHANTOM LIBERTY): Make a manual save before choosing! Side with Reed -> unlocks Bald Eagle, Fang, Wild Dog, Crowbar (Body 20), and Erebus OR Militech Canto Mk.6 (mutually exclusive craft). Side with Songbird -> unlocks Murphy\'s Law, Pariah (kill Reed), and Quantum Tuner.',
  'somewhat damaged':
    'MUTUALLY EXCLUSIVE CRAFT (REED ROUTE): You only get ONE Behavioral Imprint component — choose between crafting Erebus (SMG) OR Militech Canto Mk.6 (Cyberdeck). Also grab Crowbar behind the Body 20 door.',
  'the killing moon':
    'CHOICE-LOCKED LOOT (SONGBIRD ROUTE): Refuse to hand Songbird to Reed and defeat Reed at the launchpad to loot Pariah. Sending Songbird to the moon unlocks Quantum Tuner afterward.',
  'prototype in the scraper':
    'CHOICE-LOCKED LOOT: Choose to LET HASAN GO at the end of the gig. Handing him to Zetatech locks out Go Your Own Way and the Ambition pistol.',
  'no easy way out':
    'CHOICE-LOCKED LOOT: When Angelica Whelan arrives at the clinic, REFUSE her deal and defeat her to loot Cheetah. Accepting her deal locks you out of Cheetah.',
  'shot by both sides':
    'CHOICE-LOCKED LOOT: Side with Bree and kill Dante Caruso to loot Ol\' Reliable (you can ALSO pick up Riskit from the small table). Siding with Dante gives only Riskit and locks out Ol\' Reliable.',
  'waiting for dodger':
    'CHOICE-LOCKED LOOT: Fight and defeat Dodger in the garage to loot Rosco. Resolving the standoff peacefully skips the weapon drop.',
  'dazed and confused':
    'CHOICE-LOCKED LOOT: Have Lina Malina tell Tool that he is her sister to unlock the free Arch "Malina Mobile" motorcycle (in addition to Baby Boomer).',
  'the man who killed jason foreman':
    'CHOICE-LOCKED LOOT: Spare Leon Rinder at the end to receive his stash coordinates and code 1975 (triggers Addicted to Chaos for the Dezerter shotgun).',
  'dog eat dog':
    'MISSABLE SHARD: Grab the Cyberware Capacity Shard (+3/+4) from the EBM Petrochem Stadium Parking Garage cache before leaving (reach Level 25+ first for Tier 4).',
  'concrete cage trap':
    'MISSABLE LOOT: Pick up Hypercritical from Tiny Mike\'s bathroom counter before finishing the gig — the apartment cannot be re-entered afterward.'
};

// Rebuild missions list preserving Main Jobs, Gigs, Tarot, Cyberpsychos + full Side Jobs + full Minor Jobs
const keepTypes = new Set(['Main Job', 'Gig', 'Tarot', 'Cyberpsycho']);
const kept = missionsDoc.missions.filter((m) => keepTypes.has(m.type));

const seenNorm = new Set(kept.map((m) => norm(m.name)));
const combinedSideMinor = [];

for (const m of [...parsedSide, ...parsedMinor]) {
  const k = norm(m.name);
  if (!k || seenNorm.has(k)) continue;
  seenNorm.add(k);
  combinedSideMinor.push(m);
}

for (const [name, group, location, objective, isPL] of MUST_HAVE_MINOR) {
  const k = norm(name);
  if (seenNorm.has(k)) continue;
  seenNorm.add(k);
  combinedSideMinor.push({
    id: `minor-job-${slugify(name)}`,
    name,
    type: 'Minor Job',
    group,
    location,
    objective,
    phantomLiberty: Boolean(isPL)
  });
}

// Reorder cleanly: Main Jobs -> Side Jobs -> Minor Jobs -> Gigs -> Tarot -> Cyberpsychos
const mainJobs = kept.filter((m) => m.type === 'Main Job');
const gigs = kept.filter((m) => m.type === 'Gig');
const tarots = kept.filter((m) => m.type === 'Tarot');
const psychos = kept.filter((m) => m.type === 'Cyberpsycho');
const sideJobs = combinedSideMinor.filter((m) => m.type === 'Side Job');
const minorJobs = combinedSideMinor.filter((m) => m.type === 'Minor Job');

const allMissions = [...mainJobs, ...sideJobs, ...minorJobs, ...gigs, ...tarots, ...psychos].map(
  (m, idx) => {
    const cw = MISSION_CHOICE_WARNINGS[norm(m.name)];
    return {
      ...m,
      choiceWarning: cw || m.choiceWarning || '',
      order: idx + 1
    };
  }
);

missionsDoc.missions = allMissions;
fs.writeFileSync(MISSIONS_PATH, JSON.stringify(missionsDoc, null, 2), 'utf8');

// 2. Fix Caliburn "Murkmobile" & add explicit acquisitionType / choiceNote on items.json
// acquisitionType: 'missable' | 'choice' | 'unlock-after' | 'standard'
const ITEM_ACQUISITION_OVERRIDES = {
  'caliburn-murkmobile': {
    missable: false,
    acquisitionType: 'unlock-after',
    choiceNote:
      'NOT missable during Ghost Town — simply stays locked until you complete Ghost Town AND reach Street Cred 40, then spawns permanently in the Badlands tunnel (Murk Man Returns Again Once More Forever).',
    howToGet: [
      'Detailed guide:',
      '1. NOT missable during Ghost Town: This car simply does not spawn until AFTER you finish the main job "Ghost Town" and reach Street Cred 40.',
      '2. Wait a couple of in-game days after Ghost Town, then fast travel to Sunset Motel (Badlands) and drive into the long Raffen Shiv cave tunnel.',
      '3. Halfway through the tunnel, look inside the open shipping container on the side to claim the matte-black Rayfield Caliburn "Murkmobile" for free (triggers "Murk Man Returns Again Once More Forever").',
      '',
      'Requirement: Complete Ghost Town + Street Cred 40.'
    ].join('\n')
  },
  'chaos': {
    acquisitionType: 'choice',
    choiceNote: 'Mutually exclusive with Doom Doom: Royce MUST die in The Pickup so you can loot Chaos.'
  },
  'doom-doom': {
    acquisitionType: 'choice',
    choiceNote: 'Mutually exclusive with Chaos: Keep Dum Dum alive in The Pickup, then defeat and loot him in Second Conflict.'
  },
  'sir-john-phallustiff': {
    acquisitionType: 'choice',
    choiceNote: 'Requires siding with Meredith Stout (or paying with her credchip) in The Pickup to unlock Venus in Furs.'
  },
  'la-chingona-dorada': {
    acquisitionType: 'choice',
    choiceNote: 'Requires sending Jackie\'s body to his family (NOT Viktor) after The Heist to unlock Heroes.'
  },
  'quartz-bandit': {
    acquisitionType: 'choice',
    choiceNote: 'Free only if you refuse to help Panam kill Nash in Ghost Town (otherwise still buyable via Autofixer; helping Panam gives Widow Maker).'
  },
  'shion-coyote': {
    acquisitionType: 'choice',
    choiceNote: 'WARNING: Getting the free red version by betraying Panam to Saul permanently locks out Panam\'s later quests (including Stinger) and the Aldecaldos ending.'
  },
  'porsche-911': {
    acquisitionType: 'choice',
    choiceNote: 'Spare Grayson (or loot the access card from his body) in Chippin\' In to open the shipping container.'
  },
  'ofive': {
    acquisitionType: 'choice',
    choiceNote: 'Use the Body dialogue option in Beat on the Brat: Arroyo so Buck bets O\'Five before the fight.'
  },
  'type-66-cthulhu': {
    acquisitionType: 'choice',
    choiceNote: 'Free if you convince Claire to spare Sampson in The Beast in Me (otherwise buyable via Autofixer later).'
  },
  'ambition': {
    acquisitionType: 'choice',
    choiceNote: 'Must choose to LET HASAN GO in Prototype in the Scraper (PL) so he gifts it in Go Your Own Way.'
  },
  'cheetah': {
    acquisitionType: 'choice',
    choiceNote: 'Must REFUSE Angelica Whelan\'s deal and defeat her in No Easy Way Out (PL).'
  },
  'ol-reliable': {
    acquisitionType: 'choice',
    choiceNote: 'Side with Bree and kill Dante Caruso in Shot by Both Sides (PL). Siding with Dante locks this out.'
  },
  'riskit': {
    acquisitionType: 'choice',
    choiceNote: 'Side with Dante in Shot by Both Sides, OR side with Bree and pick it up from the small table before leaving.'
  },
  'rosco': {
    acquisitionType: 'choice',
    choiceNote: 'Fight and defeat Dodger in Waiting for Dodger (PL); peaceful resolution skips the drop.'
  },
  'dezerter': {
    acquisitionType: 'choice',
    choiceNote: 'Spare Leon Rinder in The Man Who Killed Jason Foreman (PL) to get garage code 1975.'
  },
  'arch-malina-mobile': {
    acquisitionType: 'choice',
    choiceNote: 'In Dazed and Confused (PL), have Lina say Tool is her sister to unlock the free bike.'
  },
  'bald-eagle': {
    acquisitionType: 'choice',
    choiceNote: 'Phantom Liberty Reed route (Firestarter) only — locks out Songbird route items (Pariah, Murphy\'s Law, Quantum Tuner).'
  },
  'fang': {
    acquisitionType: 'choice',
    choiceNote: 'Phantom Liberty Reed route (Firestarter) only — looted from Kurt Hansen.'
  },
  'wild-dog': {
    acquisitionType: 'choice',
    choiceNote: 'Phantom Liberty Reed route (Firestarter) only — looted from Kurt Hansen.'
  },
  'crowbar': {
    acquisitionType: 'choice',
    choiceNote: 'Phantom Liberty Reed route (Somewhat Damaged) only — behind a Body 20 door.'
  },
  'erebus': {
    acquisitionType: 'choice',
    choiceNote: 'Phantom Liberty Reed route (Somewhat Damaged) — mutually exclusive with crafting Militech Canto Mk.6.'
  },
  'pariah': {
    acquisitionType: 'choice',
    choiceNote: 'Phantom Liberty Songbird route (The Killing Moon) only — defeat Solomon Reed at the launchpad.'
  },
  'murphys-law': {
    acquisitionType: 'choice',
    choiceNote: 'Phantom Liberty Songbird route only — loot Albert Murphy during the escape.'
  },
  'ba-xing-chong': {
    acquisitionType: 'unlock-after',
    choiceNote: 'NOT missable — unlocks AFTER completing any ending with an Adam Smasher fight (use his Access Token on the Ebunike).'
  },
  'mox': {
    acquisitionType: 'unlock-after',
    choiceNote: 'Unlocks AFTER completing Judy\'s questline (Pyramid Song) — Judy texts you and leaves it on her kitchen table.'
  },
  'umbra-x-mod2': {
    acquisitionType: 'unlock-after',
    choiceNote: 'Unlocks ~24 in-game hours AFTER Lucretia My Reflection inside the Wild Blue hotel (Dogtown).'
  },
  'borzaya': {
    acquisitionType: 'unlock-after',
    choiceNote: 'Unlocks AFTER Lucretia My Reflection at the airdrop near Brave Atlas (Dogtown).'
  }
};

for (const item of itemsDoc.items) {
  const ov = ITEM_ACQUISITION_OVERRIDES[item.id];
  if (ov) {
    Object.assign(item, ov);
  } else if (item.missable) {
    item.acquisitionType = 'missable';
  }
}

fs.writeFileSync(ITEMS_PATH, JSON.stringify(itemsDoc, null, 2), 'utf8');
fs.rmSync(RAW_PATH, { force: true });

console.log(
  `Missions updated: ${allMissions.length} total (Main: ${mainJobs.length}, Side: ${sideJobs.length}, Minor: ${minorJobs.length}, Gigs: ${gigs.length}, Tarot: ${tarots.length}, Psychos: ${psychos.length})`
);
console.log(
  `Missions with choiceWarning: ${allMissions.filter((m) => m.choiceWarning).length} | Items with choiceNote/unlockCondition: ${itemsDoc.items.filter((i) => i.choiceNote).length}`
);
