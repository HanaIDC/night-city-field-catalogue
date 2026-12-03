import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const RAW_PATH = path.join(DATA_DIR, '_missions_raw.json');
const MISSIONS_PATH = path.join(DATA_DIR, 'missions.json');
const EGGS_PATH = path.join(DATA_DIR, 'easter-eggs.json');

const raw = JSON.parse(fs.readFileSync(RAW_PATH, 'utf8'));
const API_BASE = 'https://cyberpunk.fandom.com/api.php';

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

    // First cell is Title, second is Locations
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
    if (/^(See also|Notes|References|Gallery|Trivia|Minor Jobs)$/i.test(h2)) {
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
    if (trimmed.startsWith('!')) continue; // header cell
    if (trimmed.startsWith('|-')) {
      flushRow();
      continue;
    }
    if (trimmed.startsWith('|')) {
      if (currentCell.trim()) {
        currentRowCells.push(currentCell.trim());
      }
      // Handle single-line multi-cell `| a || b || c`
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

// Parse Main Jobs & Side Jobs
const mainJobs = parseMissionTables(raw['Cyberpunk 2077 Main Jobs'] || '', 'Main Job');
const sideJobs = parseMissionTables(raw['Cyberpunk 2077 Side Jobs'] || '', 'Side Job');

// Fetch rendered HTML of Gigs page to parse DPL tables
const gigsRes = await fetch(
  `${API_BASE}?${new URLSearchParams({
    action: 'parse',
    format: 'json',
    page: 'Cyberpunk 2077 Gigs',
    prop: 'text'
  }).toString()}`,
  { headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' } }
);
const gigsJson = await gigsRes.json();
const gigsHtml = gigsJson.parse?.text?.['*'] || '';

const FIXER_BY_DISTRICT = {
  Watson: 'Watson — Regina Jones',
  Westbrook: 'Westbrook — Wakako Okada',
  Pacifica: 'Pacifica — Mr. Hands',
  'City Center': 'City Center — Dino Dinovic',
  Heywood: 'Heywood — Sebastian "Padre" Ibarra',
  'Santo Domingo': 'Santo Domingo — Muamar "El Capitan" Reyes',
  Badlands: 'Badlands — Dakota Smith',
  Dogtown: 'Dogtown — Mr. Hands (PL)'
};

function stripHtml(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const gigs = [];
// Split HTML by <h3> sections
const h3Parts = gigsHtml.split(/<h3[^>]*>/i);
for (let i = 1; i < h3Parts.length; i++) {
  const part = h3Parts[i];
  const headingMatch = part.match(/^([\s\S]*?)<\/h3>/i);
  if (!headingMatch) continue;
  const district = stripHtml(headingMatch[1]).replace(/\[\]$/, '').trim();
  if (!FIXER_BY_DISTRICT[district]) continue;

  const groupLabel = FIXER_BY_DISTRICT[district];
  const isPL = district === 'Dogtown';

  const rowMatches = part.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const rm of rowMatches) {
    const tdMatches = [...rm[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) =>
      stripHtml(m[1])
    );
    if (tdMatches.length >= 2) {
      const title = tdMatches[0].replace(/^Gig:\s*/i, '').trim();
      const objective = tdMatches[2] || '';
      const subdistrict = tdMatches[3] || district;
      if (!title) continue;
      gigs.push({
        id: `gig-${slugify(title)}`,
        name: `Gig: ${title}`,
        type: 'Gig',
        group: groupLabel,
        location: subdistrict !== district ? `${subdistrict}, ${district}` : district,
        objective,
        phantomLiberty: isPL
      });
    }
  }
}

// Deduplicate by ID just in case
const seenMissionIds = new Set();
const allMissions = [];
let order = 0;
for (const m of [...mainJobs, ...sideJobs, ...gigs]) {
  let id = m.id;
  if (seenMissionIds.has(id)) {
    id = `${id}-${order + 1}`;
  }
  seenMissionIds.add(id);
  order += 1;
  allMissions.push({ ...m, id, order });
}

const missionsDoc = {
  schemaVersion: 1,
  title: 'Cyberpunk 2077 100% Mission & Gig Tracker',
  missions: allMissions
};

fs.writeFileSync(MISSIONS_PATH, JSON.stringify(missionsDoc, null, 2), 'utf8');
fs.rmSync(RAW_PATH, { force: true });

console.log(
  `Saved missions.json: ${allMissions.length} total (Main Jobs: ${mainJobs.length}, Side Jobs: ${sideJobs.length}, Gigs: ${gigs.length})`
);

// Build detailed Easter Eggs & Secrets catalogue (separate from the user's 157-item checklist)
const easterEggs = [
  {
    id: 'ee-balatro-jokers',
    name: "Balatro: Jim B.'s 10 Joker Hunt",
    reference: 'Balatro (Update 2.2)',
    district: 'Night City (10 locations, sequential)',
    reward: '"Joker of Night City" T-Shirt + Balatro Card Trophy in V\'s apartment',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Trigger Jim B.\'s text/call in Update 2.2+ and collect all 10 hidden Balatro Joker cards in strict sequential order.',
      '',
      'Detailed guide:',
      '- Prerequisite: Patch 2.2 or newer. Play/roam normally until you receive a text message and phone call from "Jim B." asking you to find rogue Jokers across Night City.',
      '- IMPORTANT: You MUST collect all 10 Jokers in order (1 to 10). Visiting a spot early will not spawn the card.',
      '- 1. Ride the Bus — North Oak (Westbrook): Check the bus stop shelter right outside the Columbarium.',
      '- 2. Golden Joker — North Oak (Westbrook): Inspect the golden bird/animal statue in the center of the traffic roundabout just below the Columbarium.',
      '- 3. Lucky Cat — Kabuki (Watson): Go to Misty\'s Esoterica and check around her shop entrance/counter.',
      '- 4. Driver\'s License — Downtown (City Center): Go to Delamain HQ and climb onto the roof directly above the main front entrance.',
      '- 5. Splash — Corpo Plaza (City Center): Fast travel to Canary Plaza, take the nearby ladder down into the water, and dive to the bottom near the docks.',
      '- 6. Spare Trousers — Corpo Plaza (City Center): Enter the Jinguji clothing store and check behind the main counter/display partition behind the clerk.',
      '- 7. Hologram — City Center Roundabout: Go to the dead center of the City Center roundabout and climb onto the central glass-and-metal roof canopy.',
      '- 8. Sixth Sense — Jig-Jig Street (Westbrook): Fast travel to Jig-Jig Street, turn around, and check the feet/base of the giant four-armed statue.',
      '- 9. Lusty Joker — Jig-Jig Street (Westbrook): Right next to the Jig-Jig Street neon sign, enter the small strip club with the glowing kissing-lips neon sign and check near the bar.',
      '- 10. Ramen — Japantown (Westbrook): Go to the ramen/food shop near Rainbow Cadenza and enter the backroom to grab the final Joker card AND the "Joker of Night City" T-shirt.',
      '- Completion: After picking up #10, Jim B. calls you one final time and a permanent Balatro playing-card trophy (featuring Johnny, Jackie, and Rogue) appears in V\'s apartment.'
    ].join('\n')
  },
  {
    id: 'ee-ff06b5',
    name: 'FF:06:B5 Mystery & Arasaka Tower 3D',
    reference: 'Cyberpunk 2077 / The Witcher 3 Meta-Mystery',
    district: 'Badlands (Biotechnica Flats)',
    reward: 'Free Mackinaw "Demiurge" monster truck + Polyhistor cutscene',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Solve the Arasaka Tower 3D arcade cabinet in the abandoned church, enter the hidden server codes, and wait on the Protein Farm mattress at 4:00 AM.',
      '',
      'Detailed guide:',
      '- Travel to the Abandoned Church in the Protein Farm area of Biotechnica Flats (Badlands, southwest corner of the map).',
      '- Step 1: Read the laptop inside the church and inspect the Arasaka Tower 3D arcade cabinet.',
      '- Step 2: Play Arasaka Tower 3D. In the maze levels, locate the hidden secret rooms/switches (or complete the secret path to unlock the terminal codes).',
      '- Step 3: Go to the nearby abandoned mattress in the desert just south of the church/Protein Farm (you will see a QR/cube symbol painted nearby).',
      '- Step 4: Stand on the mattress and wait (do NOT use Wait menu for the final minutes — let in-game time pass through 04:00 AM to ~05:00 AM while standing on the mattress).',
      '- Step 5: V collapses into a Relic malfunction cutscene featuring the mysterious magenta cube and Polyhistor.',
      '- Reward: When V wakes up, the Mackinaw "Demiurge" monster truck is parked right next to you — enter it to add it permanently to your garage.'
    ].join('\n')
  },
  {
    id: 'ee-dev-room',
    name: 'CDPR Developer Secret Room (Code 605185)',
    reference: 'CD Projekt Red Dev Team Tribute',
    district: 'Kabuki (Watson)',
    reward: 'Developer photo wall + Johnny Silverhand playing acoustic guitar',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Open the locked garage in Kabuki Market using keypad code 605185.',
      '',
      'Detailed guide:',
      '- Fast travel to Kabuki Market in Watson.',
      '- Walk down to the lower level of the circular market plaza and look along the outer wall for a closed shuttered garage with a keypad next to it (near the stairs leading down).',
      '- Enter the code 605185 on the keypad (the original Cyberpunk 2077 release date, 10/12/2020? No — it\'s the dev easter egg code 605185).',
      '- Step inside, sit on the sofa, and turn on the large monitor to view photos of the Cyberpunk 2077 development team while Johnny Silverhand appears beside you playing guitar.'
    ].join('\n')
  },
  {
    id: 'ee-edgerunners',
    name: "Cyberpunk: Edgerunners — David's Jacket & Memorials",
    reference: 'Cyberpunk: Edgerunners (Netflix Anime)',
    district: 'Santo Domingo / City Center / North Oak',
    reward: "David's Jacket (Iconic), Guts Shotgun, & Crew Memorial Niches",
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Watch the Edgerunners BD wreath in Arroyo to trigger Over the Edge, loot Rebecca\'s shotgun in Memorial Park, and visit the crew\'s niches at the Columbarium.',
      '',
      'Detailed guide:',
      '- Part 1 (David\'s Jacket): Fast travel to Megabuilding H4 in Arroyo (Santo Domingo). Look in the alley to the left of the main entrance for a green Edgerunners graffiti tag and a trash can with a glowing BD wreath.',
      '- Put on the BD wreath to trigger the side job Over the Edge. Message Muamar "El Capitan" Reyes, wait 24 in-game hours for Falco\'s text, and pick up David\'s Jacket from El Capitan\'s drop-off at the dam.',
      '- Part 2 (Rebecca\'s Shotgun — Guts): Fast travel to Corpo Plaza / Memorial Park. Walk up the stairs to the top grassy level where three monks are meditating and check the first bush on the left.',
      '- Part 3 (Columbarium Memorials): Visit the Columbarium in North Oak (Westbrook) to read the dedicated memorial niches for David Martinez, Rebecca, Maine, Dorio, Pilar, Kiwi, and Gloria Martinez.'
    ].join('\n')
  },
  {
    id: 'ee-blade-runner',
    name: 'Blade Runner — Roy Batty "Tears in Rain" Rooftop',
    reference: 'Blade Runner (1982)',
    district: 'Vista del Rey (Heywood)',
    reward: 'Rainstorm trigger + Roy Batty rooftop scene + Columbarium niche',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Ride the elevator to the roof of the abandoned Advocet Hotel in Vista del Rey.',
      '',
      'Detailed guide:',
      '- Fast travel to Congress & MLK in Vista del Rey (Heywood) and head northeast to the abandoned Advocet Hotel (large neon sign on the building).',
      '- Enter the open ground-floor lobby and take the working elevator all the way up to the rooftop.',
      '- As you step onto the roof, the weather automatically shifts to heavy rain and fog.',
      '- Walk forward to find a kneeling android holding a white origami/real dove, recreating Roy Batty\'s iconic final scene from Blade Runner.',
      '- Bonus: You can also find Roy Batty\'s memorial niche ("All those moments will be lost in time") at the North Oak Columbarium.'
    ].join('\n')
  },
  {
    id: 'ee-hideo-kojima',
    name: 'Hideo Kojima (Hideyoshi Oshima) Cameo',
    reference: 'Hideo Kojima / Kojima Productions',
    district: 'Konpeki Plaza (Watson)',
    reward: 'Unique dialogue cameo with Hideo Kojima',
    phantomLiberty: false,
    missable: true,
    howToDoIt: [
      'Quick summary: Visit the Konpeki Plaza hotel bar before going up to the elevator during The Heist.',
      '',
      'Detailed guide:',
      '- During Act 1 Main Job The Heist, after checking into Konpeki Plaza with Jackie, do NOT immediately go into the elevator to your suite.',
      '- Turn right and walk into the hotel lounge/bar area.',
      '- In one of the booths, you will see Hideyoshi Oshima (modeled directly after Hideo Kojima) talking to guests about wanting to capture raw human emotion in braindances.',
      '- Stand nearby to hear his full conversation and speak to him.',
      '',
      'Missable: Only accessible during The Heist inside Konpeki Plaza.'
    ].join('\n')
  },
  {
    id: 'ee-death-stranding',
    name: 'Death Stranding — BB Pod',
    reference: 'Death Stranding (Kojima Productions)',
    district: 'NCPD Lab (Watson)',
    reward: 'Inspectable BB-28 Pod prop in the lab',
    phantomLiberty: false,
    missable: true,
    howToDoIt: [
      'Quick summary: Inspect the glowing orange Bridge Baby pod on a side table inside the NCPD forensics lab during The Hunt.',
      '',
      'Detailed guide:',
      '- Progress River Ward\'s side job questline until you reach The Hunt.',
      '- Break into the NCPD laboratory with River to retrieve Randy\'s files.',
      '- Before leaving the lab, explore the side storage/examination room off the main lab floor.',
      '- On a medical desk/counter sits a glowing orange BB Pod from Death Stranding (with a label referencing Bridge Baby), which you can scan and inspect.',
      '',
      'Missable: The NCPD lab interior is only accessible during The Hunt.'
    ].join('\n')
  },
  {
    id: 'ee-portal-glados',
    name: 'Portal — Delamain GLaDOS Personality',
    reference: 'Portal / Valve',
    district: 'Coastview (Pacifica)',
    reward: 'Full GLaDOS voice lines & ambush sequence',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Play Epistrophy: Coastview to meet the rogue Delamain cab voiced by Ellen McLain (GLaDOS).',
      '',
      'Detailed guide:',
      '- Start the Delamain questline (Human Nature -> Tune Up -> Epistrophy).',
      '- Track Epistrophy: Coastview and drive to Pacifica.',
      '- Follow the rogue Delamain cab as it speaks in GLaDOS\'s exact voice and cadence, quoting Portal ("I\'m going to kill you, and all the cake is gone").',
      '- Survive the Scavenger ambush it leads you into under the overpass to complete the encounter.'
    ].join('\n')
  },
  {
    id: 'ee-the-office',
    name: 'The Office — "In Japan, Heart Surgeon #1"',
    reference: 'The Office (US)',
    district: 'Kabuki (Watson)',
    reward: 'Iconic Scalpel Katana + full Hidetoshi monologue',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Complete the side job Big in Japan from Dennis at the Afterlife.',
      '',
      'Detailed guide:',
      '- In Act 2, visit the Afterlife bar in Watson and talk to Dennis Cranmer near the entrance to start Big in Japan.',
      '- Travel to Kabuki, open the fridge containing the "package" (a man named Haruyoshi), and carry him out past the Tyger Claws to the getaway car.',
      '- Deliver him to Dennis by the docks. Haruyoshi delivers a near-word-for-word cyberpunk parody of Hidetoshi\'s famous "In Japan, heart surgeon, number one, steady hand" monologue from The Office.',
      '- Reward: Dennis also hands you the Iconic katana Scalpel.'
    ].join('\n')
  },
  {
    id: 'ee-gta-san-andreas',
    name: 'GTA: San Andreas — "Follow the Damn Train, JC"',
    reference: 'Grand Theft Auto: San Andreas',
    district: 'Badlands (East)',
    reward: 'Archived conversation shard parodying Big Smoke & CJ',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Inspect the crashed dirt bike and two bodies at the entrance of the Badlands train tunnel.',
      '',
      'Detailed guide:',
      '- Drive to the eastern Badlands near the railroad tracks leading into a tunnel north of the Nomad camp / east of the Solar Power Station.',
      '- Right outside the train tunnel entrance, look for a wrecked dirt bike and two deceased riders ("JC" and "Little Smoke").',
      '- Loot the shard on the body to read their final conversation complaining about failing to follow the train.'
    ].join('\n')
  },
  {
    id: 'ee-mad-max',
    name: 'Mad Max: Fury Road — Furiosa & The War Rig',
    reference: 'Mad Max: Fury Road (2015)',
    district: 'Biotechnica Flats (Badlands)',
    reward: 'Wrecked War Rig scene + Charlize Fury shard',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Explore the southern edge of Biotechnica Flats in the Badlands to find the crashed War Rig and Furiosa.',
      '',
      'Detailed guide:',
      '- Fast travel to Biotechnica Flats or Protein Farm in the southern Badlands.',
      '- Drive east/southeast along the desert dirt roads near the greenhouse perimeter until you spot a massive wrecked armored semi-truck (the War Rig) surrounded by white-painted corpses.',
      '- Inspect the body of "Charlize Fury" and read the shard detailing her escape with the wives from "Immortal Joe".'
    ].join('\n')
  },
  {
    id: 'ee-terminator-2',
    name: 'Terminator 2 — Truck & T-800 in the Canal',
    reference: 'Terminator 2: Judgment Day (1991)',
    district: 'Pacifica / Rancho Coronado Drainage Canal',
    reward: 'Wrecked semi-truck, dirt bike, and "Arnold" shard',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Walk down into the concrete drainage canal bordering Pacifica/Santo Domingo to find the crashed semi-truck and motorcycle.',
      '',
      'Detailed guide:',
      '- Head to the large concrete storm drain canal running along the border between Pacifica and Santo Domingo (near the highway overpass).',
      '- Drop into the canal and look for a wrecked cargo truck smashed into a pillar alongside a dirt bike and a leather-jacketed cyborg corpse.',
      '- Loot the shard on the body referencing saving "John" from an assassin sent from the future.'
    ].join('\n')
  },
  {
    id: 'ee-witcher-3',
    name: 'The Witcher 3 — Ciri Magazine, Roach Race & Gwynbleidd',
    reference: 'The Witcher 3: Wild Hunt',
    district: 'Arasaka Tower (Corpo) / Night City Arcades',
    reward: 'Playable Roach Race arcade game + Witcher cosmetics/sword',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Check V\'s office drawer in the Corpo prologue for the Ciri magazine, play Roach Race arcades around Night City, and link GOG for Witcher gear.',
      '',
      'Detailed guide:',
      '- 1. Ciri Magazine (Corpo Lifepath): During The Corpo-Rat prologue, before leaving V\'s office at Arasaka Tower, open the desk drawer to find a Retro Gaming magazine featuring Ciri on the cover.',
      '- 2. Roach Race Arcade: Walk up to any playable "Roach Race" arcade cabinet (e.g., at the Glen apartment, Northside, or Coyote Cojo) to play a full side-scrolling Witcher minigame. Getting #1 on the leaderboard rewards a Cowboy outfit and eddies.',
      '- 3. Linked GOG Gear: Linking your GOG account (with The Witcher 3 owned) unlocks the Iconic Gwynbleidd sword, Wolf School jacket, and Wild Hunt vest in V\'s apartment stash.'
    ].join('\n')
  },
  {
    id: 'ee-matrix',
    name: 'The Matrix — Red Pill / Blue Pill & Morpheus Reference',
    reference: 'The Matrix (1999)',
    district: 'Multiple (Main Story & Badlands)',
    reward: 'Red/Blue pill visual motif + Misty\'s blockers + Badlands chair',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Spot the red/blue pill choice with Misty\'s Omega Blockers & Pseudoendotrizine, plus the Morpheus/Neo scene in the Badlands.',
      '',
      'Detailed guide:',
      '- Main Story: Misty gives V two bottles of pills — orange/red (Pseudoendotrizine to let Johnny take over) and blue (Omega Blockers to suppress Johnny), a direct nod to Keanu Reeves\'s role as Neo.',
      '- Badlands Rooftop/Desert Reference: In the Badlands near the movie set / abandoned trailers, you can also find a shard referencing "Thomas Anderson" and waking up from a simulation.'
    ].join('\n')
  },
  {
    id: 'ee-half-life-3',
    name: 'Half-Life 3 — "No Life 3" Shard & Crowbar',
    reference: 'Half-Life / Valve',
    district: 'Badlands (Eastern Desert)',
    reward: '"No Life 3" humorous shard',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Find the fallen researcher in an orange hazmat-style suit holding a crowbar in the Badlands.',
      '',
      'Detailed guide:',
      '- Travel to the eastern Badlands near the rocky canyon/trailer outskirts.',
      '- Locate the body of a bearded scientist wearing glasses near a crowbar.',
      '- Read the shard titled "No Life 3" joking about a legendary third installment that fans waited decades for.'
    ].join('\n')
  },
  {
    id: 'ee-batman-murkman',
    name: 'Batman — Murk Man Cave & Batmobile',
    reference: 'Batman (DC Comics)',
    district: 'Badlands (Raffen Shiv Tunnel)',
    reward: 'Free Rayfield Caliburn "Murkmobile" + Murk Man shard',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Return to the Badlands tunnel from Ghost Town at Street Cred 40+ to find Murk Man\'s lair and free black Caliburn.',
      '',
      'Detailed guide:',
      '- Complete the main job Ghost Town with Panam and reach Street Cred 40.',
      '- Wait a few in-game days, then return to the long desert cave/tunnel where you fought Nash and the Raffen Shiv.',
      '- Halfway inside the tunnel, look inside the open shipping container on the side to find the matte-black Rayfield Caliburn "Murkmobile", a chest of gear, and a shard explaining Murk Man\'s vigilante origin story (a direct Batman parody).',
      '',
      'Requirement: Street Cred 40.'
    ].join('\n')
  },
  {
    id: 'ee-fallout-vault',
    name: 'Fallout — Vault-Tec Bunker & "Number 101"',
    reference: 'Fallout (Bethesda / Interplay)',
    district: 'Badlands (Southern Desert)',
    reward: 'Hidden underground bunker scene & shard',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Find the small underground survival bunker in the southern Badlands referencing Fallout\'s Vault dwellers.',
      '',
      'Detailed guide:',
      '- Explore the arid hills in the southern Badlands near the solar arrays / abandoned shacks.',
      '- Look for a hatch/corrugated shelter with blue-and-yellow jumpsuits and supplies stacked inside.',
      '- Read the shard on the desk joking about waiting out the apocalypse in a numbered vault.'
    ].join('\n')
  },
  {
    id: 'ee-dark-souls-bonfire',
    name: 'Dark Souls — Coiled Sword Bonfire',
    reference: 'Dark Souls (FromSoftware)',
    district: 'Dogtown (Terra Cognita)',
    reward: 'Interactive Bonfire with "Ignite" prompt',
    phantomLiberty: true,
    missable: false,
    howToDoIt: [
      'Quick summary: Locate the hidden sword-in-ashes bonfire inside Dogtown and ignite it.',
      '',
      'Detailed guide:',
      '- Requires Phantom Liberty. Travel to the ruined exhibition/interior area near Terra Cognita / Dogtown backstreets.',
      '- Look inside a quiet alcove/ruined chamber for a pile of ash with a rusted blade jammed upright into the center — a direct recreation of a Dark Souls Bonfire.',
      '- Walk up to it and interact to ignite the flame.'
    ].join('\n')
  },
  {
    id: 'ee-indiana-jones',
    name: 'Indiana Jones — Skeleton in the Fridge',
    reference: 'Indiana Jones and the Kingdom of the Crystal Skull',
    district: 'Badlands Landfill',
    reward: 'Visual easter egg + Fedora hat loot',
    phantomLiberty: false,
    missable: false,
    howToDoIt: [
      'Quick summary: Search the Badlands garbage dump near where Dex dumped V to find a skeleton stuffed inside a refrigerator.',
      '',
      'Detailed guide:',
      '- Fast travel to the Medeski Fuel Station or drive straight to the Badlands Landfill (same area where you find Dex\'s body and Plan B).',
      '- Explore the trash mounds near the outer edge of the dump to find an open vintage refrigerator containing a skeleton wearing a fedora hat.'
    ].join('\n')
  },
  {
    id: 'ee-john-wick',
    name: 'John Wick — Dogtown Weapons Stash & "The Boogeyman"',
    reference: 'John Wick (Keanu Reeves)',
    district: 'Dogtown (EBM Petrochem Stadium)',
    reward: 'Weapon vendor dialogue & hidden case nod',
    phantomLiberty: true,
    missable: false,
    howToDoIt: [
      'Quick summary: Visit the black market weapons area inside the EBM Petrochem Stadium in Dogtown for the John Wick gun-case nod.',
      '',
      'Detailed guide:',
      '- Requires Phantom Liberty. Enter the EBM Petrochem Stadium black market in Dogtown.',
      '- Look around the weapon stalls and cases near the firearms vendors for a sleek black tactical weapon case labeled with a "Mr. Wick" / Continental-style reference, prompting a subtle reaction from Johnny Silverhand.'
    ].join('\n')
  }
];

fs.writeFileSync(
  EGGS_PATH,
  JSON.stringify({ schemaVersion: 1, title: 'Easter Eggs & Secrets', items: easterEggs }, null, 2),
  'utf8'
);

console.log(`Saved easter-eggs.json: ${easterEggs.length} detailed easter eggs.`);
