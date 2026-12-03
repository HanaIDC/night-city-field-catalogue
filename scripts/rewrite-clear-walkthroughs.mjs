import fs from 'node:fs';
import path from 'node:path';

const ITEMS_PATH = path.resolve('Y:\\Cyberpunk item list\\data\\items.json');
const PINS_PATH = path.resolve('Y:\\Cyberpunk item list\\data\\map-pins.json');

const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));
const mapData = JSON.parse(fs.readFileSync(PINS_PATH, 'utf8'));
const pinByItem = {};
for (const p of mapData.pins) {
  if (p.targetType === 'item') pinByItem[p.targetId] = p;
}

// Hand-crafted crystal-clear step-by-step overrides for items that had vague or 1-line wiki text
const CLEAR_OVERRIDES = {
  'cheetah': [
    '1. Trigger the Phantom Liberty side job "No Easy Way Out" (Coach Fred texts you in Dogtown about Aaron McCarlson).',
    '2. Go to the Dogtown ripperdoc clinic with Aaron. When Angelica Whelan (Animals boss) shows up, REFUSE her deal and fight her.',
    '3. Defeat Angie and loot Cheetah directly from her body (accepting her deal locks you out of this weapon).'
  ],
  'dying-night': [
    '1. Finish the prologue / Act 1 opening mission "The Rescue" and return to Megabuilding H10 (Little China, Watson).',
    '2. Take the elevator down or walk out of V\'s apartment to Robert Wilson\'s 2nd Amendment gun shop on the same floor.',
    '3. Talk to Wilson (side job "The Gun") and claim Dying Night from his shop inventory for 0 eddies.'
  ],
  'lexington-x-mod2': [
    '1. After Act 1 begins, wait for Robert Wilson (2nd Amendment gun shop outside V\'s H10 apartment in Watson) to text you about a shooting contest ("Shoot to Thrill").',
    '2. Enter the shooting range behind his counter and bring a fast-firing automatic pistol (e.g., Lexington or Dying Night).',
    '3. Score at least 42+ hits to finish in 1st place (shoot targets multiple times — every hit counts). Wilson hands you Lexington x-MOD2 immediately.'
  ],
  'ogou': [
    '1. Accept Mr. Hands\'s Dogtown gig "Treating Symptoms" (Phantom Liberty).',
    '2. Fight your way through the Voodoo Boys facility until you reach the large central chamber.',
    '3. Destroy the boss mech (Robot R Mk.2) and loot Ogou directly from its wreckage before leaving.'
  ],
  'pariah': [
    '1. During the Phantom Liberty branching mission "Firestarter", choose to side with Songbird ("Help Songbird escape").',
    '2. Progress the Songbird route to the final mission "The Killing Moon" at the NCX Spaceport.',
    '3. At the launchpad standoff, refuse to hand Songbird over, draw your weapon, and defeat Solomon Reed. Loot Pariah from his body.'
  ],
  'seraph': [
    '1. Complete all 11 Fixer Gigs for Sebastian "Padre" Ibarra across Heywood (Vista del Rey, The Glen, Wellsprings).',
    '2. Padre will text you congratulating you and letting you know a reward has been delivered.',
    '3. Open V\'s Stash in any apartment (or vehicle trunk) to pick up Seraph.'
  ],
  'archangel': [
    '1. Finish Johnny\'s side jobs ("Chippin\' In" and "Blistering Love") to unlock Kerry Eurodyne\'s questline.',
    '2. Progress Kerry\'s missions through "Holdin\' On" and "Second Conflict" until you complete "A Like Supreme" (the Samurai reunion concert).',
    '3. Talk to Kerry backstage/outside after the show — he gifts you Archangel directly.'
  ],
  'crash': [
    '1. Complete Elizabeth Peralez\'s side job "I Fought the Law" to meet Detective River Ward.',
    '2. Finish River\'s follow-up mission "The Hunt" (saving Randy at Edgewood Farm), then wait for River to invite you to dinner ("Following the River").',
    '3. Spend the night/morning at Joss\'s trailer and talk to River before leaving — he gifts you Crash.'
  ],
  'mancinella': [
    '1. Progress the Phantom Liberty main story until Mr. Hands calls you for the side job "Run This Town" (after Hansen\'s fate is decided).',
    '2. Meet Mr. Hands at the Heavy Hearts Club in Dogtown to receive your Aguila disguise.',
    '3. Mr. Hands hands you Mancinella during the briefing so you can impersonate Aguilar.'
  ],
  'ol-reliable': [
    '1. Accept Mr. Hands\'s Dogtown gig "Shot by Both Sides" (Phantom Liberty) and meet Bree Whitney.',
    '2. Complete the underground Militech Cynosure lab section with Bree until NetWatch agent Dante Caruso confronts you at the exit.',
    '3. Side with Bree, fight and kill Dante Caruso, then loot Ol\' Reliable from his body (siding with Dante gives Riskit instead).'
  ],
  'rosco': [
    '1. Accept Mr. Hands\'s Dogtown gig "Waiting for Dodger" (Phantom Liberty) to rescue two NCPD officers.',
    '2. Reach the police station garage where gang boss Dodger arrives with his crew.',
    '3. Provoke a fight (or shoot Dodger when the standoff starts), defeat him, and loot Rosco from his body.'
  ],
  'buzzsaw': [
    '1. Open your map in Northside (Watson) and look for the Suspected Organized Crime Activity (skull icon) directly behind the Northside ripperdoc.',
    '2. Clear the Maelstrom enemies and defeat the boss, Yelena Sidorova.',
    '3. Loot the Buzzsaw Crafting Spec from Yelena\'s body, then open your Crafting menu (Inventory -> Crafting) to craft it.'
  ],
  'pizdets': [
    '1. Accept Mr. Hands\'s Dogtown gig "Spy in the Jungle" (Phantom Liberty).',
    '2. Follow the trail through the ruined museum/jungle interior until you confront the Soviet boss, Boris Ribakov.',
    '3. Defeat Boris Ribakov and loot Pizdets directly from his body.'
  ],
  'yinglong': [
    '1. Open your map in Wellsprings (Heywood) and locate the Suspected Organized Crime Activity (skull icon) near the western docks/warehouses.',
    '2. Clear the enemies and defeat the boss, Denzel Cryer.',
    '3. Loot the Yinglong Crafting Spec from his body, then open your Crafting menu to craft the weapon.'
  ],
  'moron-labe': [
    '1. Open your map in West Wind Estate (Pacifica) and locate the Suspected Organized Crime Activity (skull icon) among the ruined apartment blocks.',
    '2. Clear the Scavengers and defeat the boss, Anton Kolev.',
    '3. Loot the Moron Labe Crafting Spec from Anton Kolev\'s body, then craft it in your Crafting menu.'
  ],
  'psalm-11-6': [
    '1. Open your map in Northside (Watson) and locate the Suspected Organized Crime Activity "Just Say No" (skull icon in the northern industrial yard).',
    '2. Defeat the Maelstrom boss Tom Ayer (make sure he does not glitch into terrain — quick-save before the fight).',
    '3. Loot the Psalm 11:6 Crafting Spec from Tom Ayer\'s body and craft it in your Crafting menu.'
  ],
  'bloody-maria': [
    '1. Complete all 11 Fixer Gigs for Muamar "El Capitan" Reyes across Santo Domingo (Arroyo and Rancho Coronado).',
    '2. Wait for El Capitan\'s congratulatory text message.',
    '3. Open V\'s Stash in any apartment or vehicle trunk to collect Bloody Maria.'
  ],
  'order': [
    '1. Requires Phantom Liberty. Fast travel to the EBM Petrochem Stadium in Dogtown.',
    '2. Walk into the stadium\'s black market concourse and find Herold Lowe (the iconic weapons dealer in the back corner stall).',
    '3. Buy Order directly from Herold\'s inventory — this is the only way to obtain it.'
  ],
  'sovereign': [
    '1. Open your map in Japantown (Westbrook) and locate the Suspected Organized Crime Activity "Modern Labor Market" (skull icon).',
    '2. Clear the Tyger Claws and defeat the boss, Shinobu Imai.',
    '3. Loot the Sovereign Crafting Spec from Shinobu Imai\'s body, then craft it in your Crafting menu.'
  ],
  'the-headsman': [
    '1. Open your map in North Oak (Westbrook) and find the Suspected Organized Crime Activity (skull icon) at a Militech checkpoint.',
    '2. Destroy the heavy Militech Minotaur mech.',
    '3. Loot The Headsman Crafting Spec from the destroyed mech, then craft it in your Crafting menu.'
  ],
  'breakthrough': [
    '1. Open your map in Rancho Coronado (Santo Domingo) and locate the Suspected Organized Crime Activity "New Boss, New Rules" (skull icon).',
    '2. Clear the 6th Street enemies and defeat the boss, Olga Elisabeth Longmead.',
    '3. Loot the Breakthrough Crafting Spec from her body, then craft it in your Crafting menu.'
  ],
  'overwatch': [
    '1. Complete Panam\'s main jobs ("Ghost Town" and "Lightning Breaks"), then wait for her urgent call to start the side job "Riders on the Storm".',
    '2. Rescue Saul from the Wraith camp and escape the haboob sandstorm to the abandoned farmhouse.',
    '3. The next morning, talk to Panam outside by her truck — she gifts you Overwatch (leaning right beside her bike).'
  ],
  'byakko': [
    '1. Complete all 8 Fixer Gigs for Wakako Okada across Westbrook (Japantown, Charter Hill, North Oak).',
    '2. Wait for Wakako\'s text message confirming your reward has been delivered.',
    '3. Open V\'s Stash in any apartment or vehicle trunk to collect Byakko.'
  ],
  'scalpel': [
    '1. In Act 2, visit the Afterlife bar in Watson and speak to Dennis Cranmer near the entrance to start the side job "Big in Japan".',
    '2. Go to Kabuki, open the fridge to find the "package" (Haruyoshi), carry him out past the Tyger Claws, and drive him to Dennis by the docks.',
    '3. After Haruyoshi finishes his speech, Dennis rewards you with the Scalpel katana.'
  ],
  'sihil': [
    '1. Complete the quest "Clampdown" (added in Update 2.5).',
    '2. Watch your phone for text messages from Ariadne and reply to them.',
    '3. Return to V\'s apartment and open the reward crate inside to loot Sihil (alongside the Ursine outfit).'
  ],
  'agaou': [
    '1. Requires Phantom Liberty. Open your map in Dogtown and head to the Increased Criminal Activity (large skull icon) at the Luxor High Wellness Spa.',
    '2. Fight through the Voodoo Boys stronghold until you defeat the boss, Ayo Zarin.',
    '3. Loot Agaou directly from Ayo Zarin\'s body.'
  ],
  'blue-fang': [
    '1. Drive or fast travel to Jackson Plains in the southern Badlands (near the Biotechnica Flats / highway border).',
    '2. Find the Melee Weapon Vendor icon on your map (small knife symbol in the trailer settlement).',
    '3. Buy Blue Fang directly from the vendor\'s stock.'
  ],
  'fang': [
    '1. During the Phantom Liberty branching mission "Firestarter", choose to side with Solomon Reed ("Help Reed capture Songbird").',
    '2. Fight Kurt Hansen in the boss arena at the end of the mission.',
    '3. Defeat Kurt Hansen and loot Fang (plus Bald Eagle and Wild Dog) directly from his body.'
  ],
  'headhunter': [
    '1. Fast travel to West Wind Estate in Pacifica (southwestern city coast).',
    '2. Walk to the Melee Weapon Vendor (knife icon on your map) inside the West Wind Estate market area.',
    '3. Buy Headhunter directly from the vendor\'s inventory.'
  ],
  'ozobs-nose': [
    '1. In Act 2 (after "Transmission" / progressing the main story), wait for a text from Ozob Bozo to trigger the side job "Send in the Clowns".',
    '2. Pick Ozob up in Japantown and drive him to the restaurant in Little China. Wait while he goes inside, then defeat the Tyger Claws who ambush you.',
    '3. Talk to Ozob afterward — he rewards you with the Ozob\'s Nose grenade crafting spec.'
  ],
  'hypercritical': [
    '1. Accept Regina Jones\'s gig "Concrete Cage Trap" in Watson (Kabuki/Little China area).',
    '2. Reach Tiny Mike\'s apartment to rescue him. Before leaving the apartment, check the bathroom counter (or talk to Tiny Mike during the escape) to pick up Hypercritical.',
    '3. Manual save before starting the gig — once completed, you cannot re-enter the apartment.'
  ],
  'ambition': [
    '1. Accept Mr. Hands\'s Dogtown gig "Prototype in the Scraper" (Phantom Liberty) and locate Hasan Demir.',
    '2. At the end of the gig, choose to LET HASAN GO (do not hand him over to Zetatech).',
    '3. Wait a day or two until Hasan texts you to start the follow-up job "Go Your Own Way". Meet him and he gifts you Ambition.'
  ],
  'tinker-bell': [
    '1. Progress River Ward\'s side job "The Hunt" until you infiltrate Edgewood Farm.',
    '2. Enter the main farmhouse (the white house, NOT the barn) and go upstairs to the locked/hidden security room (press the button under the desk in the adjacent office to open the hidden door).',
    '3. Pick up Tinker Bell from the table inside the security room before finishing the mission.'
  ],
  'cottonmouth': [
    '1. Progress the main job "The Space in Between" with Judy until you visit Fingers\'s clinic on Jig-Jig Street (Japantown).',
    '2. Before leaving the clinic, walk into Fingers\'s back bedroom (right next to his operating chair).',
    '3. Pick up Cottonmouth lying right on top of his bed.'
  ],
  'death-and-taxes': [
    '1. Progress Judy\'s side job "Ex-Factor" until you meet Maiko Maeda in her office at Clouds (Megabuilding H8, Japantown).',
    '2. Before leaving Maiko\'s office, look on the coffee table / sofa beside her desk.',
    '3. Pick up Death and Taxes directly from the table/sofa.'
  ],
  'cocktail-stick': [
    '1. During the Act 2 main job "Automatic Love", infiltrate the VIP floor of Clouds (Megabuilding H8, Japantown).',
    '2. Enter Evelyn Parker\'s dressing room (the pink-lit vanity room near Woodman\'s office).',
    '3. Pick up Cocktail Stick lying on the vanity table.'
  ],
  'tsumetogi': [
    '1. Progress Judy\'s questline to the side job "Pisces" (takeover of Clouds in Megabuilding H8, Japantown).',
    '2. When the meeting with the Tyger Claw bosses turns into a fight in the penthouse screening room, look on the low table in front of the couches (or loot Hiromi Sato).',
    '3. Grab Tsumetogi before leaving the penthouse.'
  ],
  'butchers-cleaver': [
    '1. During the Act 2 main job "M\'ap Tann Pelen" in Pacifica, walk to the butcher shop to meet Placide.',
    '2. Right after Placide chops the chicken and tells you to follow him, turn back to the butcher counter where he was standing.',
    '3. Pick up Butcher\'s Cleaver stuck right into the cutting board/counter before leaving.'
  ],
  'gold-plated-baseball-bat': [
    '1. Progress Kerry\'s questline to the side job "Second Conflict" and visit Denny\'s villa in North Oak.',
    '2. After Denny and Henry argue outside, walk over to the empty swimming pool filled with wet cement.',
    '3. Pick up the Gold-Plated Baseball Bat lying right inside the cement-filled pool.'
  ],
  'stinger': [
    '1. IMPORTANT: Do this right after "Riders on the Storm" and BEFORE Panam\'s Basilisk is ready in "Queen of the Highway" (otherwise the quest disappears permanently!).',
    '2. Visit the Aldecaldos camp and speak to Mitch sitting by Scorpion\'s belongings to start "I\'ll Fly Away".',
    '3. Help Mitch give Scorpion a funeral send-off at the cliffside; Mitch gifts you Stinger at the end.'
  ],
  'satori': [
    '1. During Act 1 main job "The Heist", after Saburo Arasaka is killed and T-Bug opens the balcony doors, DO NOT jump down to the ledge immediately.',
    '2. Turn around and run UP the stairs inside Yorinobu\'s penthouse to the rooftop landing pad.',
    '3. Defeat the two guards by Saburo\'s AV, open the AV door, and grab Satori leaning inside.'
  ],
  'nehan': [
    '1. During Act 1 main job "The Heist", after Saburo Arasaka is killed inside Yorinobu\'s penthouse, walk directly over to Saburo\'s body on the floor.',
    '2. Loot Nehan directly from Saburo\'s body before leaving the penthouse (pairs with Satori for a bleed-heal combo).'
  ],
  'kongou': [
    '1. During Act 1 main job "The Heist", once you enter Yorinobu Arasaka\'s penthouse in Konpeki Plaza, walk over to his bed.',
    '2. Look on the nightstand right beside the bed and pick up Kongou before the lockdown sequence.'
  ]
};

let updated = 0;
for (const item of catalogue.items) {
  const pin = pinByItem[item.id];
  const existingLines = item.howToGet.split('\n');
  const callouts = existingLines.filter((l) => /^(Missable|Fallback|Requirement):/.test(l.trim()));

  if (CLEAR_OVERRIDES[item.id]) {
    const steps = [...CLEAR_OVERRIDES[item.id]];
    if (pin && !steps[0].includes('Fast travel')) {
      steps.unshift(`Fast travel: ${pin.fastTravel} (${pin.district}) — click "Open full map" above to see the exact pin.`);
    }
    item.howToGet = [
      'Detailed guide:',
      ...steps,
      ...(callouts.length > 0 ? ['', ...callouts] : [])
    ].join('\n');
    updated++;
    continue;
  }

  // Clean up remaining items so they never repeat "Quick summary" redundantly or have broken "1. Can be purchased from:" stubs
  const cleanedSteps = [];
  let summary = '';
  for (const raw of existingLines) {
    const t = raw.trim();
    if (!t || t === 'Detailed guide:' || /^(Missable|Fallback|Requirement):/.test(t)) continue;
    if (t.startsWith('Quick summary:')) {
      summary = t.slice('Quick summary:'.length).trim();
      continue;
    }
    const stripped = t.replace(/^\d+\.\s*/, '').replace(/^-\s*/, '').trim();
    if (/^Can be purchased from:?$/i.test(stripped)) continue;
    if (/^Quest \/ Trigger:/i.test(stripped) && cleanedSteps.length > 0) continue;
    cleanedSteps.push(stripped);
  }

  // Merge stub lines and deduplicate summary vs steps
  const finalSteps = [];
  if (pin) {
    finalSteps.push(`1. Fast travel to ${pin.fastTravel} (${pin.district}) — click the map preview above to zoom in.`);
    finalSteps.push(`2. ${pin.hint}`);
  } else if (summary) {
    finalSteps.push(`1. ${summary}`);
  }

  for (const st of cleanedSteps) {
    const norm = st.toLowerCase();
    if (pin && (norm.includes(pin.fastTravel.toLowerCase()) || norm.includes(pin.hint.toLowerCase().slice(0, 28)))) {
      continue;
    }
    if (summary && norm === summary.toLowerCase()) continue;
    finalSteps.push(`${finalSteps.length + 1}. ${st}`);
  }

  item.howToGet = [
    'Detailed guide:',
    ...finalSteps,
    ...(callouts.length > 0 ? ['', ...callouts] : [])
  ].join('\n');
  updated++;
}

fs.writeFileSync(ITEMS_PATH, JSON.stringify(catalogue, null, 2), 'utf8');
console.log(`Rewrote and clarified all ${updated} item guides.`);
