import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const WIKI_PATH = path.join(DATA_DIR, '_all_missions_wiki.json');
const MISSIONS_PATH = path.join(DATA_DIR, 'missions.json');

const wikiMeta = JSON.parse(fs.readFileSync(WIKI_PATH, 'utf8'));
const doc = JSON.parse(fs.readFileSync(MISSIONS_PATH, 'utf8'));

const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^gig:\s*/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/['"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Comprehensive 2nd-mission / choice-gated unlock rules (normalized mission name -> unlockCondition)
const CHOICE_LOCKED_MISSIONS = {
  'the corpo rat': 'Lifepath-locked: Corpo lifepath prologue only.',
  'war pigs': 'Lifepath-locked (2nd mission): Corpo lifepath only — unlocks in Act 2 (loot Apparition from Frank).',
  'the nomad': 'Lifepath-locked: Nomad lifepath prologue only.',
  'these boots are made for walkin': 'Lifepath-locked (2nd mission): Nomad lifepath only — unlocks in Act 2 (recover Galena "Rattler").',
  'the streetkid': 'Lifepath-locked: Streetkid lifepath prologue only.',
  'small man big mouth': 'Lifepath-locked (2nd mission): Streetkid lifepath only — unlocks in Act 2 from Kirk Sawyer.',
  'venus in furs': '2nd mission (choice-locked): Requires siding with Meredith Stout (or paying Maelstrom with her credchip) in The Pickup. Rewards Sir John Phallustiff.',
  'heroes': 'Choice-affected: Send Jackie\'s body to his family (NOT Viktor) in The Heist for the full funeral and La Chingona Dorada.',
  'love rollercoaster': 'Missable hidden job: Must be started by talking to the guys at the Pacifica rollercoaster BEFORE completing Double Life.',
  'ill fly away': 'Missable 2nd mission: Complete with Mitch AFTER Riders on the Storm and BEFORE Panam\'s Basilisk is ready in Queen of the Highway (rewards Stinger).',
  'there is a light that never goes out': '2nd mission (choice-locked): Requires agreeing to go with Joshua Stephenson in Sinnerman instead of killing him.',
  'they wont go when i go': '2nd mission (choice-locked): Continuation of There Is a Light That Never Goes Out (requires staying through the Sinnerman chain).',
  'pyramid song': '2nd mission (choice-locked): Requires completing Pisces WITHOUT accepting Maiko\'s payment.',
  'sex on wheels': '2nd mission: Unlocks shortly after completing Gig: Life\'s Work (rewards free Quadra Turbo-R V-Tech).',
  'go your own way': '2nd mission (choice-locked, PL): Requires choosing to LET HASAN GO in Gig: Prototype in the Scraper (rewards Ambition).',
  'addicted to chaos': '2nd mission (choice-locked, PL): Requires SPARING Leon Rinder in Gig: The Man Who Killed Jason Foreman (code 1975 for Dezerter).',
  'the killing moon': '2nd mission (Songbird route, PL): Requires siding with Songbird in Firestarter (locks out Reed route missions/loot).',
  'from her to eternity': '2nd mission (Songbird route, PL): Unlocks after sending Songbird to the moon in The Killing Moon (rewards Quantum Tuner).',
  'black steel in the hour of chaos': '2nd mission (Reed route, PL): Requires siding with Solomon Reed in Firestarter (locks out Songbird route missions/loot).',
  'somewhat damaged': '2nd mission (Reed route, PL): Continuation of Black Steel in the Hour of Chaos (Crowbar + Erebus OR Militech Canto Mk.6).',
  'leave in silence': '2nd mission (Reed route, PL): Epilogue to Somewhat Damaged.',
  'who wants to live forever': '2nd mission (Tower ending, PL): Requires handing Songbird over alive to Reed/Myers.',
  'things done changed': '2nd mission (Tower ending, PL): Final epilogue of Who Wants to Live Forever.',
  'for whom the bell tolls': '2nd mission (Rogue ending): Requires completing Blistering Love and choosing Rogue on Misty\'s rooftop.',
  'knockin on heavens door': '2nd mission (Rogue ending): Continuation of For Whom the Bell Tolls (rewards Pride & Prejudice).',
  'we gotta live together': '2nd mission (Aldecaldos ending): Requires completing Panam\'s questline (do NOT betray her to Saul) and calling Panam on Misty\'s rooftop (rewards Amnesty).',
  'forward to death': '2nd mission (Aldecaldos ending): Continuation of We Gotta Live Together.',
  'belly of the beast': '2nd mission (Aldecaldos ending): Continuation of Forward to Death.',
  'last caress': '2nd mission (Arasaka / Devil ending): Choose to trust Hanako Arasaka on Misty\'s rooftop.',
  'totalimmortal': '2nd mission (Arasaka / Devil ending): Continuation of Last Caress.',
  'where is my mind': '2nd mission (Arasaka / Devil ending): Epilogue of Totalimmortal.',
  'dont fear the reaper': 'Secret Ending (choice-locked): Pick the 3 exact Johnny oil-field dialogue lines in Chippin\' In ("Nah, fucked that up too" -> "What do you want from me?" -> "OK. But as second chances go, this is your last."), then wait ~5 minutes on Misty\'s rooftop.',
  'blistering love': '2nd mission: Unlocks after completing Chippin\' In and agreeing to take Rogue on a date.',
  'holdin on': '2nd mission: Unlocks after completing Blistering Love (starts Kerry Eurodyne\'s questline).',
  'second conflict': '2nd mission: Unlocks after Holdin\' On (Doom Doom available here ONLY if Dum Dum survived The Pickup).',
  'a like supreme': '2nd mission: Unlocks after Second Conflict (rewards Archangel).',
  'rebel rebel': '2nd mission: Unlocks after A Like Supreme.',
  'i dont wanna hear it': '2nd mission: Unlocks after Rebel! Rebel!',
  'off the leash': '2nd mission: Unlocks after I Don\'t Wanna Hear It.',
  'boat drinks': '2nd mission: Final Kerry Eurodyne job after Off the Leash.',
  'following the river': '2nd mission: Unlocks after completing River Ward\'s The Hunt (rewards Crash).',
  'stairway to heaven': '2nd mission: Second Zen Master meditation — unlocks after Imagine.',
  'poem of the atoms': '2nd mission: Third Zen Master meditation — unlocks after Stairway to Heaven.',
  'meetings along the edge': '2nd mission: Final Zen Master meditation — unlocks after Poem of the Atoms.',
  'spray paint': '2nd mission: Unlocks after helping Brendan in I Can See Clearly Now.',
  'coin operated boy': '2nd mission: Final Brendan job — unlocks after Spray Paint.',
  'murk man returns again once more forever': 'Unlocks after Ghost Town + Street Cred 40 (NOT missable — free Caliburn "Murkmobile").',
  'moving heat': '2nd mission (PL): Unlocks after Firestarter (steal Sport R-7 "Charon").',
  'run this town': '2nd mission (PL): Unlocks after Hansen\'s fate in Firestarter (rewards Mancinella).',
  'new person same old mistakes': '2nd mission (PL): Unlocks after completing Gig: Waiting for Dodger (check Bill\'s hot dog stand).',
  'i really want to stay at your house': 'Repeatable romance hangout job — unlocks after completing a romance partner\'s questline.'
};

const existingByNorm = new Map();
for (const m of doc.missions) {
  existingByNorm.set(norm(m.name), m);
}

let addedFromWiki = 0;
for (const [title, meta] of Object.entries(wikiMeta)) {
  if (!meta.hasInfobox) continue;
  const k = norm(title);
  if (!k || existingByNorm.has(k)) continue;

  const loc = [meta.subDistrict, meta.district].filter(Boolean).join(', ');
  const group =
    meta.type === 'Gig'
      ? meta.giver
        ? `${meta.district || 'Night City'} — ${meta.giver}${meta.phantomLiberty ? ' (PL)' : ''}`
        : `${meta.district || 'Night City'}${meta.phantomLiberty ? ' (PL)' : ''}`
      : meta.act
        ? `${meta.act}${meta.phantomLiberty ? ' (PL)' : ''}`
        : meta.giver
          ? `${meta.type}s — ${meta.giver}`
          : meta.phantomLiberty
            ? `Phantom Liberty — ${meta.type}s`
            : `Night City — ${meta.type}s`;

  const entry = {
    id: `${slugify(meta.type)}-${slugify(title)}`,
    name: title,
    type: meta.type,
    group,
    location: loc || (meta.phantomLiberty ? 'Dogtown' : 'Night City'),
    objective: meta.objective || (meta.previous ? `Follows: ${meta.previous}` : ''),
    phantomLiberty: Boolean(meta.phantomLiberty),
    order: doc.missions.length + 1
  };
  doc.missions.push(entry);
  existingByNorm.set(k, entry);
  addedFromWiki++;
}

// Ensure (Don't Fear) The Reaper & I Really Want to Stay at Your House & New Person, Same Old Mistakes are present
const EXTRA_ENSURE = [
  ['(Don\'t Fear) The Reaper', 'Main Job', 'Secret Ending (Nocturne Op55N1)', 'Arasaka Tower', 'Solo assault on Arasaka Tower with Johnny Silverhand', false],
  ['I Really Want to Stay at Your House', 'Side Job', 'Romance Hangouts (Update 2.1)', 'V\'s Apartments', 'Invite your romance partner over for a repeatable hangout', false],
  ['New Person, Same Old Mistakes', 'Minor Job', 'Phantom Liberty — Minor Jobs', 'Dogtown', 'Follow-up after Waiting for Dodger (Bill\'s hot dog stand)', true]
];

for (const [name, type, group, location, objective, isPL] of EXTRA_ENSURE) {
  const k = norm(name);
  if (!existingByNorm.has(k)) {
    const entry = {
      id: `${slugify(type)}-${slugify(name)}`,
      name,
      type,
      group,
      location,
      objective,
      phantomLiberty: isPL,
      order: doc.missions.length + 1
    };
    doc.missions.push(entry);
    existingByNorm.set(k, entry);
    addedFromWiki++;
  }
}

// Re-sort into clean canonical type order and attach choiceLocked + unlockCondition
const TYPE_ORDER = {
  'Main Job': 1,
  'Side Job': 2,
  'Minor Job': 3,
  Gig: 4,
  Tarot: 5,
  Cyberpsycho: 6
};

doc.missions.sort((a, b) => (TYPE_ORDER[a.type] || 9) - (TYPE_ORDER[b.type] || 9) || a.order - b.order);

let choiceLockedCount = 0;
doc.missions = doc.missions.map((m, idx) => {
  const k = norm(m.name);
  const unlockCond = CHOICE_LOCKED_MISSIONS[k] || '';
  const isChoiceLocked = Boolean(unlockCond);
  if (isChoiceLocked) choiceLockedCount++;
  return {
    ...m,
    choiceLocked: isChoiceLocked,
    unlockCondition: unlockCond,
    order: idx + 1
  };
});

fs.writeFileSync(MISSIONS_PATH, JSON.stringify(doc, null, 2), 'utf8');
fs.rmSync(WIKI_PATH, { force: true });

const counts = {};
for (const m of doc.missions) counts[m.type] = (counts[m.type] || 0) + 1;
console.log(`Complete missions.json saved: ${doc.missions.length} total!`, counts);
console.log(`Added ${addedFromWiki} missing Wiki missions. Choice-gated / 2nd missions tagged: ${choiceLockedCount}.`);
