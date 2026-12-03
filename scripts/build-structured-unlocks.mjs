import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const MISSIONS_PATH = path.join(DATA_DIR, 'missions.json');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');

const missionsDoc = JSON.parse(fs.readFileSync(MISSIONS_PATH, 'utf8'));
const itemsDoc = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));

const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^gig:\s*/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const missionIdByNorm = new Map();
for (const m of missionsDoc.missions) missionIdByNorm.set(norm(m.name), m.id);

const itemIdByNorm = new Map();
for (const it of itemsDoc.items) itemIdByNorm.set(norm(it.name), it.id);

function resolveMissions(names = []) {
  return names.map((n) => missionIdByNorm.get(norm(n))).filter(Boolean);
}

function resolveItems(names = []) {
  return names.map((n) => itemIdByNorm.get(norm(n))).filter(Boolean);
}

// Structured unlockDetails for every 2nd / Choice-Gated Mission
const STRUCTURED = {
  'the corpo rat': {
    howToPrevent: 'Select the Corpo lifepath when starting a new game.',
    gainedItems: ['Apparition']
  },
  'war pigs': {
    prereqs: ['The Corpo-Rat'],
    howToPrevent: 'Requires Corpo lifepath. In Act 2, answer Frank\'s call in Watson and defeat/loot him to get Apparition (non-Corpo V can still buy Apparition from Herold Lowe in Dogtown).',
    gainedItems: ['Apparition']
  },
  'the nomad': {
    howToPrevent: 'Select the Nomad lifepath when starting a new game.',
    gainedItems: ['Galena "Rattler"']
  },
  'these boots are made for walkin': {
    prereqs: ['The Nomad'],
    howToPrevent: 'Requires Nomad lifepath. In Act 2, follow the beacon in the Badlands landfill and pay Lana (or take the car) to recover Galena "Rattler".',
    gainedItems: ['Galena "Rattler"']
  },
  'the streetkid': {
    howToPrevent: 'Select the Streetkid lifepath when starting a new game.'
  },
  'small man big mouth': {
    prereqs: ['The Streetkid'],
    howToPrevent: 'Requires Streetkid lifepath. Answer Kirk Sawyer\'s call in Act 2 at El Coyote Cojo.'
  },
  'venus in furs': {
    prereqs: ['The Pickup'],
    howToPrevent: 'In The Pickup, meet Meredith Stout beforehand and either pay Royce with her infected credchip OR fight Maelstrom so Militech storms All Foods and Meredith survives. Do NOT wipe the credchip and warn Royce.',
    gainedItems: ['Sir John Phallustiff']
  },
  'heroes': {
    prereqs: ['The Heist'],
    howToPrevent: 'At the end of The Heist (inside Delamain), choose "Send him to his family." Sending Jackie\'s body to Viktor skips the funeral and permanently locks out La Chingona Dorada.',
    gainedItems: ['La Chingona Dorada', "Jackie's Arch"]
  },
  'love rollercoaster': {
    prereqs: ['Double Life'],
    howToPrevent: 'Visit the Pacifica rollercoaster and talk to the group repairing it BEFORE completing Double Life (if missed, you can still repair the fuse box yourself later, but the quest itself disappears).'
  },
  'ill fly away': {
    prereqs: ['Riders on the Storm'],
    howToPrevent: 'Talk to Mitch at the Aldecaldos camp RIGHT AFTER Riders on the Storm and BEFORE starting Queen of the Highway (once Panam\'s Basilisk is ready, this mission and Stinger are permanently lost).',
    gainedItems: ['Stinger']
  },
  'there is a light that never goes out': {
    prereqs: ['Sinnerman'],
    howToPrevent: 'During Sinnerman, do NOT shoot Joshua Stephenson at the police car — agree to get into the NCPD vehicle and hear him out.'
  },
  'they wont go when i go': {
    prereqs: ['There Is a Light That Never Goes Out'],
    howToPrevent: 'Stay with Joshua through the diner conversation in There Is a Light That Never Goes Out (do not accept Rachel\'s buyout offer to walk away).'
  },
  'pyramid song': {
    prereqs: ['Pisces'],
    howToPrevent: 'During Pisces, refuse Maiko\'s money (either side with Judy\'s plan or take over without taking Maiko\'s eddies). Accepting Maiko\'s eddies locks out Pyramid Song, Mox, and MaxTac Armor.',
    gainedItems: ['Mox', 'MaxTac Armor Set (3 pieces)']
  },
  'sex on wheels': {
    prereqs: ["Life's Work"],
    howToPrevent: 'Complete Gig: Life\'s Work in Heywood, wait 1–2 in-game days for Jake Estevez\'s text, then collect the car from his garage.',
    gainedItems: ['Turbo-R V-Tech']
  },
  'go your own way': {
    prereqs: ['Prototype in the Scraper'],
    howToPrevent: 'At the end of Gig: Prototype in the Scraper (Dogtown), choose to LET HASAN GO. Handing Hasan over to Zetatech permanently locks out this mission and Ambition.',
    gainedItems: ['Ambition']
  },
  'addicted to chaos': {
    prereqs: ['The Man Who Killed Jason Foreman'],
    howToPrevent: 'At the end of Gig: The Man Who Killed Jason Foreman (Dogtown), SPARE Leon Rinder so he gives you his stash location and code 1975 for Dezerter.',
    gainedItems: ['Dezerter']
  },
  'the killing moon': {
    prereqs: ['Firestarter'],
    howToPrevent: 'Make a manual save before Firestarter! Choose "Help Songbird escape" to unlock this route. Warning: Choosing this permanently locks out Reed\'s route missions and loot.',
    gainedItems: ['Pariah', "Murphy's Law"],
    lostItems: ['Bald Eagle', 'Fang', 'Wild Dog', 'Crowbar', 'Erebus'],
    lostMissions: ['Black Steel in the Hour of Chaos', 'Somewhat Damaged']
  },
  'from her to eternity': {
    prereqs: ['The Killing Moon'],
    howToPrevent: 'At the end of The Killing Moon, refuse to hand Songbird to Reed and send her to the moon. Wait a few days for Songbird\'s message to claim the Iconic Quantum Tuner cyberware.',
    lostMissions: ['Who Wants to Live Forever', 'Things Done Changed']
  },
  'black steel in the hour of chaos': {
    prereqs: ['Firestarter'],
    howToPrevent: 'Make a manual save before Firestarter! Choose "Help Reed capture Songbird" to unlock this route. Warning: Choosing this permanently locks out Songbird\'s route missions and loot.',
    gainedItems: ['Bald Eagle', 'Fang', 'Wild Dog'],
    lostItems: ['Pariah', "Murphy's Law"],
    lostMissions: ['The Killing Moon', 'From Her to Eternity']
  },
  'somewhat damaged': {
    prereqs: ['Black Steel in the Hour of Chaos'],
    howToPrevent: 'Inside the Cynosure facility: bring Body 20 (or Gorilla Arms) to open the Crowbar room, AND loot the Behavioral Imprint + Erebus/Canto spec before finishing (you can only craft Erebus OR Militech Canto Mk.6).',
    gainedItems: ['Crowbar', 'Erebus'],
    lostItems: ['Pariah', "Murphy's Law"]
  },
  'leave in silence': {
    prereqs: ['Somewhat Damaged'],
    howToPrevent: 'Unlocks automatically after completing Somewhat Damaged on the Reed route.'
  },
  'who wants to live forever': {
    prereqs: ['The Killing Moon', 'Somewhat Damaged'],
    howToPrevent: 'Hand Songbird over alive to Reed/Myers (either at the end of The Killing Moon OR by sparing her in Somewhat Damaged) to unlock the Tower ending.'
  },
  'things done changed': {
    prereqs: ['Who Wants to Live Forever'],
    howToPrevent: 'Accept Reed\'s NUSA surgery offer during Who Wants to Live Forever (Point of No Return — make a manual save first!).'
  },
  'for whom the bell tolls': {
    prereqs: ['Blistering Love', 'Nocturne Op55N1'],
    howToPrevent: 'Complete Chippin\' In and Blistering Love, then on Misty\'s rooftop choose "Think you and Rogue should go."',
    gainedItems: ['Pride', 'Prejudice']
  },
  'knockin on heavens door': {
    prereqs: ['For Whom the Bell Tolls'],
    howToPrevent: 'Follow Rogue into Arasaka Tower — grab Prejudice in the Afterlife armory beforehand and loot Pride after defeating Adam Smasher.',
    gainedItems: ['Pride', 'Prejudice', "Caretaker's Spade"]
  },
  'we gotta live together': {
    prereqs: ['Queen of the Highway', 'Nocturne Op55N1'],
    howToPrevent: 'Complete Panam\'s entire questline (NEVER betray her to Saul in With a Little Help from My Friends!), then call Panam on Misty\'s rooftop. Win Cassidy\'s bottle challenge for Amnesty.',
    gainedItems: ['Amnesty', 'Aldecaldos Rally Bolero Jacket']
  },
  'forward to death': {
    prereqs: ['We Gotta Live Together'],
    howToPrevent: 'Continuation of the Aldecaldos / Panam ending route.'
  },
  'belly of the beast': {
    prereqs: ['Forward to Death'],
    howToPrevent: 'Final Arasaka Tower assault on the Aldecaldos ending route.'
  },
  'last caress': {
    prereqs: ['Nocturne Op55N1'],
    howToPrevent: 'On Misty\'s rooftop during Nocturne Op55N1, choose to trust Hanako Arasaka (always available).'
  },
  'totalimmortal': {
    prereqs: ['Last Caress'],
    howToPrevent: 'Continuation of the Arasaka / Devil ending route.'
  },
  'where is my mind': {
    prereqs: ['Totalimmortal'],
    howToPrevent: 'Final epilogue of the Arasaka / Devil ending route.'
  },
  'dont fear the reaper': {
    prereqs: ["Chippin' In", 'Nocturne Op55N1'],
    howToPrevent: 'At Johnny\'s grave in Chippin\' In, pick these 3 EXACT lines: 1) "Nah, fucked that up too." 2) "What do you want from me?" 3) "OK. But as second chances go, this is your last." Then on Misty\'s rooftop, select the Rogue/suicide prompt and WAIT ~5 real minutes without clicking until Johnny suggests going solo.'
  },
  'blistering love': {
    prereqs: ["Chippin' In"],
    howToPrevent: 'Finish Chippin\' In and agree to take Rogue out on a date at the Silver Pixel Cloud drive-in.'
  },
  'holdin on': {
    prereqs: ['Blistering Love'],
    howToPrevent: 'Complete Blistering Love and wait for Johnny to suggest visiting Kerry Eurodyne in North Oak.'
  },
  'second conflict': {
    prereqs: ["Holdin' On", 'The Pickup'],
    howToPrevent: 'Grab Gold-Plated Baseball Bat from Denny\'s cement pool! Note: Doom Doom ONLY drops here if you kept Dum Dum alive during The Pickup.',
    gainedItems: ['Gold-Plated Baseball Bat', 'Doom Doom'],
    lostItems: ['Chaos']
  },
  'a like supreme': {
    prereqs: ['Second Conflict'],
    howToPrevent: 'Finish Second Conflict and play the Samurai reunion gig with Kerry to receive Archangel.',
    gainedItems: ['Archangel']
  },
  'rebel rebel': {
    prereqs: ['A Like Supreme'],
    howToPrevent: 'Wait ~24h after A Like Supreme for Kerry\'s call to ambush the Us Cracks van.'
  },
  'i dont wanna hear it': {
    prereqs: ['Rebel! Rebel!'],
    howToPrevent: 'Wait for Kerry\'s call after Rebel! Rebel! and meet him outside Riot club.'
  },
  'off the leash': {
    prereqs: ["I Don't Wanna Hear It"],
    howToPrevent: 'Wait for Kerry\'s call after I Don\'t Wanna Hear It to meet at Dark Matter.'
  },
  'boat drinks': {
    prereqs: ['Off the Leash'],
    howToPrevent: 'Wait for Kerry\'s final call after Off the Leash to join him on the Seamurai yacht.'
  },
  'following the river': {
    prereqs: ['The Hunt'],
    howToPrevent: 'Complete River Ward\'s The Hunt (save Randy at Edgewood Farm), then accept his dinner invitation to receive Crash.',
    gainedItems: ['Crash']
  },
  'stairway to heaven': {
    prereqs: ['Imagine'],
    howToPrevent: 'Complete the first Zen Master meditation (Imagine) in North Oak, then visit the Zen Master in Northside.'
  },
  'poem of the atoms': {
    prereqs: ['Stairway to Heaven'],
    howToPrevent: 'Complete Stairway to Heaven, then find the Zen Master in Rancho Coronado.'
  },
  'meetings along the edge': {
    prereqs: ['Poem of the Atoms'],
    howToPrevent: 'Complete Poem of the Atoms, then meet the Zen Master one last time in Biotechnica Flats.'
  },
  'spray paint': {
    prereqs: ['I Can See Clearly Now'],
    howToPrevent: 'Move the dumpster blocking Brendan in I Can See Clearly Now (Body 4), then return later to stop the vandal.'
  },
  'coin operated boy': {
    prereqs: ['Spray Paint'],
    howToPrevent: 'Return to Brendan after Spray Paint and talk to Theo to finish his storyline.'
  },
  'murk man returns again once more forever': {
    prereqs: ['Ghost Town'],
    howToPrevent: 'NOT missable! Complete Ghost Town, reach Street Cred 40, wait a few days, then drive into the Badlands Raffen Shiv tunnel for the free Caliburn "Murkmobile".',
    gainedItems: ['Caliburn "Murkmobile"']
  },
  'moving heat': {
    prereqs: ['Firestarter'],
    howToPrevent: 'Unlocks after Firestarter in Dogtown — steal the flaming Sport R-7 "Charon" from the garage.',
    gainedItems: ['Sport R-7 "Charon"']
  },
  'run this town': {
    prereqs: ['Firestarter'],
    howToPrevent: 'Unlocks after Kurt Hansen\'s fate in Firestarter — meet Mr. Hands at Heavy Hearts to receive Mancinella.',
    gainedItems: ['Mancinella']
  },
  'new person same old mistakes': {
    prereqs: ['Waiting for Dodger'],
    howToPrevent: 'Complete Gig: Waiting for Dodger in Dogtown, then wait for Bill\'s text to visit his hot dog stand.'
  },
  'i really want to stay at your house': {
    prereqs: ['Pyramid Song', 'Queen of the Highway', 'Following the River', 'Boat Drinks'],
    howToPrevent: 'Complete any romance partner\'s questline (Judy, Panam, River, or Kerry) and accept their romance to unlock repeatable apartment dates.'
  }
};

let linkedCount = 0;
for (const m of missionsDoc.missions) {
  const s = STRUCTURED[norm(m.name)];
  if (!s) continue;
  m.choiceLocked = true;
  m.unlockDetails = {
    prereqMissionIds: resolveMissions(s.prereqs),
    howToPrevent: s.howToPrevent,
    gainedItemIds: resolveItems(s.gainedItems),
    lostItemIds: resolveItems(s.lostItems),
    lostMissionIds: resolveMissions(s.lostMissions)
  };
  linkedCount++;
}

fs.writeFileSync(MISSIONS_PATH, JSON.stringify(missionsDoc, null, 2), 'utf8');
console.log(`Attached structured clickable unlockDetails to ${linkedCount} missions.`);
